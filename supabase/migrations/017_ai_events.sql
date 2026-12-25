-- One reservation per workspace, conversation and client request. No prompt bodies.
create table support.ai_events (
 workspace_id uuid references public.workspaces on delete cascade,
 conversation text not null,
 request_id uuid not null,
 started timestamptz not null default now(),
 outcome text, topic text, latency_ms integer, calls int, errors int, tokens int,
 message_id uuid references public.messages(message_id) on delete set null,
 primary key(workspace_id,conversation,request_id)
);
create index ai_period on support.ai_events(workspace_id,started);
create function public.begin_ai(w uuid, actor uuid, guest_digest text, rid uuid)
returns jsonb language plpgsql security definer set search_path='' as $$
declare who text:=coalesce('member:'||actor,'guest:'||guest_digest); recent text;
begin
 if actor is null and not exists(select from support.guests where workspace_id=w
   and digest=guest_digest and expires>now()) then raise insufficient_privilege; end if;
 insert into support.ai_events(workspace_id,conversation,request_id) values(w,who,rid)
 on conflict do nothing;
 if not found then raise sqlstate 'PT409' using message='Duplicate request'; end if;
 perform public.reserve_question(w,actor);
 select topic into recent from support.ai_events where workspace_id=w and conversation=who
 and outcome is not null and started>now()-interval '15 minutes' order by started desc limit 1;
 return jsonb_build_object('topic',recent,'tone',(select config->>'personality' from support.portals where workspace_id=w));
end $$;

-- Wrap existing, permission-checked save functions so an event and its message commit together.
create function public.finish_ai(w uuid, actor uuid, rid uuid, handle text, data jsonb, stats jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare saved jsonb; who text:=coalesce('member:'||actor,'guest:'||(data->>'digest'));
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
 return saved;
end $$;

create function public.ai_summary(w uuid,actor uuid)
returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 if not exists(select from public.memberships where workspace_id=w and user_id=actor and role='owner')
 then raise insufficient_privilege; end if;
 return (select jsonb_build_object(
 'requests',count(*),'limit',case when support.pro(w) then 5000 else 100 end,
 'monthly_questions',coalesce((select questions from support.usage where workspace_id=w and month=date_trunc('month',now())::date),0),
 'pending',count(*) filter(where outcome is null),'answers',count(*) filter(where outcome in ('answer','excerpt')),
 'escalations',count(*) filter(where outcome='escalate'),'tokens',sum(tokens),'metered',count(tokens),
 'provider_calls',coalesce(sum(calls),0),'provider_errors',coalesce(sum(errors),0),
 'avg_ms',round(avg(latency_ms)),'tickets',count(t.id),'resolved',count(*) filter(where t.status='Resolved'),
 'resolution_rate',round(count(*) filter(where t.status='Resolved')::numeric/nullif(count(t.id),0),4))
 from support.ai_events e left join public.tickets t using(message_id)
 where e.workspace_id=w and started>=date_trunc('month',now()));
end $$;

create function public.embed_allowed(handle text, parent_origin text)
returns boolean language sql stable security definer set search_path='' as $$
 select exists(select from support.portals where slug=handle and published and config->'origins' ? parent_origin)
$$;
revoke all on function public.begin_ai(uuid,uuid,text,uuid),public.finish_ai(uuid,uuid,uuid,text,jsonb,jsonb),
 public.ai_summary(uuid,uuid),public.embed_allowed(text,text) from public,anon,authenticated;
grant execute on function public.begin_ai(uuid,uuid,text,uuid),public.finish_ai(uuid,uuid,uuid,text,jsonb,jsonb),
 public.ai_summary(uuid,uuid),public.embed_allowed(text,text) to service_role;
notify pgrst,'reload schema';
