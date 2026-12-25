create or replace function public.finish_ai(w uuid, actor uuid, rid uuid, handle text, data jsonb, stats jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare ticket_id uuid; saved jsonb; who text:=coalesce('member:'||actor,'guest:'||(data->>'digest'));
begin
 if actor is null then
   saved:=public.portal_action(handle,'save',data);
 else
   saved:=public.save_chat(w,actor,data->>'question',data->'result');
 end if;
 update support.ai_events set message_id=(saved->>'message_id')::uuid,
 outcome=data#>>'{result,mode}',topic=stats->>'topic',latency_ms=(stats->>'ms')::int,
 calls=(stats->>'provider_calls')::int,errors=(stats->>'provider_errors')::int,tokens=(stats->>'tokens')::int
 where workspace_id=w and conversation=who and request_id=rid and outcome is null;
 if not found then raise sqlstate 'PT409'; end if;
 -- Save the anonymous inbox ticket in the same transaction as its message.
 if actor is null and data#>>'{result,mode}'='escalate' and exists (
   select 1 from support.portals p where p.workspace_id=w and p.slug=handle
     and p.published and (p.config->>'escalation')::boolean
 ) then
   insert into public.tickets(workspace_id,message_id,question)
   select w,m.message_id,m.question from public.messages m
   where m.workspace_id=w and m.message_id=(saved->>'message_id')::uuid
     and m.guest_id is not null and m.mode='escalate'
   returning id into strict ticket_id;
   saved:=saved||jsonb_build_object('ticket_reference',ticket_id);
 end if;
 return saved;
end $$;
