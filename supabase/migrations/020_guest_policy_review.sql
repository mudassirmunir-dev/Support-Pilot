create or replace function public.portal_action(handle text,op text,data jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare p support.portals; g uuid; w uuid; mid uuid; tid uuid; result jsonb;
begin
 select * into p from support.portals where slug=handle and published for share;
 if not found or exists(select from support.suspended where workspace_id=p.workspace_id) or not (p.config->'origins' ? (data->>'origin')) then raise insufficient_privilege; end if;
 w:=p.workspace_id;
 if handle='supportpilot' and not exists(
   select from public.workspaces b join auth.users u on u.id=b.created_by
   join public.memberships m on m.workspace_id=b.id and m.user_id=u.id
   where b.id=w and b.id=(data->>'official_workspace')::uuid
     and u.id=(data->>'official_owner')::uuid and u.email_confirmed_at is not null and m.role='owner'
 ) then raise insufficient_privilege; end if;
 if op='start' then
   perform support.consume('start:'||w||':'||(data->>'ip'),10);
   insert into support.guests(workspace_id,digest,revision,origin) values(w,data->>'digest',p.revision,data->>'origin');
   return (p.config-'origins')||jsonb_build_object('name',(select name from public.workspaces where id=w));
 end if;
 select id into g from support.guests where workspace_id=w and revision=p.revision and digest=data->>'digest'
    and origin=data->>'origin' and expires>now();
 if not found then raise insufficient_privilege; end if;
 if op='ask' then
   perform support.consume('ask:'||g,12);
   return jsonb_build_object('workspace_id',w);
 elsif op='search' then
   return (select coalesce(jsonb_agg(x),'[]') from (
    select c.document_id,d.filename,c.page_number,c.content,
     1-(c.embedding operator(extensions.<=>) ((data->'vector')::text)::extensions.vector(384)) score
    from public.chunks c join support.selection s using(workspace_id,document_id)
    join public.documents d on d.id=c.document_id and d.workspace_id=c.workspace_id
    where c.workspace_id=w and d.status='indexed' order by score desc nulls last,c.id limit 17
   ) x);
 elsif op='save' then
   result:=data->'result';
   if result->>'mode'<>'escalate' and not exists(select from support.selection
     where workspace_id=w and document_id=(result#>>'{sources,0,version}')::uuid)
   then raise insufficient_privilege; end if;
   insert into public.messages(workspace_id,guest_id,question,mode,text,sources)
    values(w,g,data->>'question',result->>'mode',result->>'text',result->'sources') returning message_id into mid;
   return jsonb_build_object('message_id',mid);
 elsif op in ('ticket','contact') and (p.config->>'escalation')::boolean then
   if op='contact' then
     -- Serialize retries within this session, after checking expiry and publication.
     perform from support.guests where id=g for update;
     select ticket_id into tid from support.contact_requests
       where guest_id=g and request_id=(data->>'request_id')::uuid;
     if found then
       if not exists(select from public.tickets t join support.contacts c on t.id=c.ticket
          where t.id=tid and t.question=data->>'question' and c.email=data->>'email')
       then raise sqlstate 'PT409'; end if;
       return jsonb_build_object('reference',tid);
     end if;
   end if;
   perform support.consume('mail:'||w||':'||(data->>'ip'),5);
   mid:=(data->>'message_id')::uuid;
   if op='contact' then
     insert into public.messages(workspace_id,guest_id,question,mode,text,sources)
      values(w,g,data->>'question','escalate','','[]') returning message_id into mid;
   end if;
   insert into public.tickets(workspace_id,message_id,question)
    select w,mid,question from public.messages where workspace_id=w and message_id=mid and guest_id=g
    on conflict(message_id) do update set question=excluded.question returning id into tid;
   if not found then raise insufficient_privilege; end if;
   if op='contact' then
     insert into support.contact_requests values(g,coalesce((data->>'request_id')::uuid,gen_random_uuid()),tid);
   end if;
   insert into support.contacts values(tid,data->>'email') on conflict do nothing;
   if found then perform support.notify_ticket((select t from public.tickets t where id=tid),'opened',tid); end if;
   return jsonb_build_object('reference',tid);
 else raise insufficient_privilege; end if;
end $$;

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
 if actor is null and stats->>'decision'='missing' and data#>>'{result,mode}'='escalate' and exists (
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
