-- The API supplies both IDs from deployment settings, never from the request body.
-- Keep the original verified membership and invitation rules private.
alter function public.business_action(uuid,uuid,text,jsonb) set schema support;
revoke execute on function support.business_action(uuid,uuid,text,jsonb) from service_role;

create function public.business_action(actor uuid,w uuid,op text,data jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare handle text:=data->>'slug';
begin
 if op='configure' then
   perform from public.workspaces where id=w for update;
   if replace(lower(handle),'-','')='supportpilot'
      or exists(select from support.portals where workspace_id=w and slug='supportpilot') then
     if handle is distinct from 'supportpilot'
        or actor is distinct from (data->>'official_owner')::uuid
        or w is distinct from (data->>'official_workspace')::uuid
        or not exists(select from public.workspaces where id=w and created_by=actor)
     then raise insufficient_privilege; end if;
   end if;
   data:=data-'official_owner'-'official_workspace';
 end if;
 return support.business_action(actor,w,op,data);
exception when unique_violation then raise sqlstate 'PT409' using message='Already reserved';
end $$;
revoke all on function public.business_action(uuid,uuid,text,jsonb) from public,anon,authenticated;
grant execute on function public.business_action(uuid,uuid,text,jsonb) to service_role;

create table support.contact_requests (
 guest_id uuid references support.guests on delete cascade,
 request_id uuid,
 ticket_id uuid references public.tickets on delete cascade,
 primary key(guest_id, request_id)
);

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
    where c.workspace_id=w and d.status='indexed' order by score desc nulls last,c.id limit 3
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

-- One source for public copy, reports and both enforced quotas.
create function public.plan_catalog() returns jsonb language sql immutable set search_path='' as $$
 select '{"free":{"documents":5,"monthly_requests":100},"pro":{"documents":100,"monthly_requests":5000}}'::jsonb
$$;
revoke all on function public.plan_catalog() from public,anon,authenticated;
grant execute on function public.plan_catalog() to service_role;

create function support.plan_limit(w uuid, metric text) returns int language sql stable set search_path='' as $$
 select (public.plan_catalog()->(case when support.pro(w) then 'pro' else 'free' end)->>metric)::int
$$;

create or replace function support.document_limit() returns trigger language plpgsql security definer set search_path='' as $$
begin
 perform from public.workspaces where id=new.workspace_id for update;
 if exists(select from support.suspended where workspace_id=new.workspace_id) then raise insufficient_privilege; end if;
 if (select count(*) from public.documents where workspace_id=new.workspace_id)>=
    support.plan_limit(new.workspace_id,'documents')
 then raise sqlstate 'PT429' using message='Document limit'; end if;
 return new;
end $$;
create or replace function public.reserve_question(w uuid, actor uuid) returns jsonb language plpgsql security definer set search_path='' as $$
declare n int;
begin
 if exists(select from support.suspended where workspace_id=w) or
 (actor is not null and not exists(select from public.memberships where workspace_id=w and user_id=actor and role='customer'))
 then raise insufficient_privilege; end if;
 insert into support.usage as u values(w,date_trunc('month',now())::date,1)
 on conflict(workspace_id,month) do update set questions=u.questions+1 returning questions into n;
 if n>support.plan_limit(w,'monthly_requests') then raise sqlstate 'PT429' using message='Question limit'; end if;
 return '{}';
end $$;
create or replace function public.ai_summary(w uuid,actor uuid)
returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 if not exists(select from public.memberships where workspace_id=w and user_id=actor and role='owner')
 then raise insufficient_privilege; end if;
 return (select jsonb_build_object(
 'requests',count(*),'limit',support.plan_limit(w,'monthly_requests'),
 'monthly_questions',coalesce((select questions from support.usage where workspace_id=w and month=date_trunc('month',now())::date),0),
 'pending',count(*) filter(where outcome is null),'answers',count(*) filter(where outcome in ('answer','excerpt')),
 'escalations',count(*) filter(where outcome='escalate'),'tokens',sum(tokens),'metered',count(tokens),
 'provider_calls',coalesce(sum(calls),0),'provider_errors',coalesce(sum(errors),0),
 'avg_ms',round(avg(latency_ms)),'tickets',count(t.id),'resolved',count(*) filter(where t.status='Resolved'),
 'resolution_rate',round(count(*) filter(where t.status='Resolved')::numeric/nullif(count(t.id),0),4))
 from support.ai_events e left join public.tickets t using(message_id)
 where e.workspace_id=w and started>=date_trunc('month',now()));
end $$;
notify pgrst,'reload schema';
