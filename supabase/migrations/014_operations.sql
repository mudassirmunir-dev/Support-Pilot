create table support.subscriptions(
 workspace_id uuid primary key references public.workspaces on delete cascade,
 subscription text unique not null, status text not null, paid_until timestamptz not null,
 ending boolean not null, changed bigint not null
);
create table support.webhooks(id text primary key, received timestamptz default now());
create table support.usage(
 workspace_id uuid references public.workspaces on delete cascade, month date,
 questions int default 0, primary key(workspace_id,month)
);

create function support.pro(w uuid) returns boolean language sql stable set search_path='' as $$
 select exists(select from support.subscriptions where workspace_id=w and status in ('active','trialing') and paid_until>now())
$$;
create function support.document_limit() returns trigger language plpgsql security definer set search_path='' as $$
begin
 perform from public.workspaces where id=new.workspace_id for update;
 if exists(select from support.suspended where workspace_id=new.workspace_id) then raise insufficient_privilege; end if;
 if (select count(*) from public.documents where workspace_id=new.workspace_id)>=
    (case when support.pro(new.workspace_id) then 100 else 5 end)
 then raise sqlstate 'PT429' using message='Document limit'; end if;
 return new;
end $$;
create trigger document_limit before insert on public.documents for each row execute function support.document_limit();

create function public.reserve_question(w uuid, actor uuid) returns jsonb language plpgsql security definer set search_path='' as $$
declare n int;
begin
 if exists(select from support.suspended where workspace_id=w) or
 (actor is not null and not exists(select from public.memberships where workspace_id=w and user_id=actor and role='customer'))
 then raise insufficient_privilege; end if;
 insert into support.usage as u values(w,date_trunc('month',now())::date,1)
 on conflict(workspace_id,month) do update set questions=u.questions+1 returning questions into n;
 if n>(case when support.pro(w) then 5000 else 100 end) then raise sqlstate 'PT429' using message='Question limit'; end if;
 return '{}';
end $$;

create function public.operations(actor uuid,w uuid,op text,data jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare result jsonb; skip_rows int:=coalesce((data->>'offset')::int,0); total int; done int;
begin
 if op='webhook' then
   insert into support.webhooks(id) values(data->>'event') on conflict do nothing;
   if not found then return '{"duplicate":true}'; end if;
   insert into support.subscriptions as s values(w,data->>'subscription',data->>'status',
     to_timestamp((data->>'until')::bigint),(data->>'ending')::boolean,(data->>'created')::bigint)
   on conflict(workspace_id) do update set subscription=excluded.subscription,status=excluded.status,
    paid_until=excluded.paid_until,ending=excluded.ending,changed=excluded.changed
   where s.changed<=excluded.changed and (s.subscription=excluded.subscription or s.status in ('canceled','incomplete_expired'));
   insert into support.audit(workspace_id,action,target) values(w,op,data->>'event');
   return '{"received":true}';
 end if;
 if op like 'platform.%' then
   -- Service-only RPC. FastAPI checks the platform UUID allowlist before dispatch.
   if actor is null then raise insufficient_privilege; end if;
   case op
    when 'platform.businesses' then select jsonb_agg(x) into result from (
      select id,name,created_at,exists(select from support.suspended where workspace_id=id) suspended
      from public.workspaces order by id limit 100 offset skip_rows) x;
    when 'platform.users' then select jsonb_agg(x) into result from (
      select id,email,created_at,email_confirmed_at from auth.users order by id limit 100 offset skip_rows) x;
    when 'platform.subscriptions' then select jsonb_agg(x) into result from (
      select * from support.subscriptions order by workspace_id limit 100 offset skip_rows) x;
    when 'platform.audit' then select jsonb_agg(x) into result from (
      select * from support.audit order by id desc limit 100 offset skip_rows) x;
    when 'platform.health' then return jsonb_build_object('database','ok',
      'pending_mail',(select count(*) from support.outbox where delivered is null),
      'failed_mail',(select count(*) from support.outbox where delivered is null and attempts>=7));
    when 'platform.pause','platform.resume' then
      if op='platform.pause' then insert into support.suspended values(w) on conflict do nothing;
      else delete from support.suspended where workspace_id=w; end if;
      insert into support.audit(actor,workspace_id,action) values(actor,w,op);
      return '{"ok":true}';
    else raise insufficient_privilege;
   end case;
   return coalesce(result,'[]');
 end if;
 if not exists(select from public.memberships where workspace_id=w and user_id=actor and role='owner')
 then raise insufficient_privilege; end if;
 if op='subscription' then return coalesce((select to_jsonb(s) from support.subscriptions s where workspace_id=w),'{}'); end if;
 if op in ('dashboard','analytics') then
   select count(*),count(*) filter(where status='Resolved') into total,done from public.tickets where workspace_id=w;
   return jsonb_build_object('tickets',total,'resolved',done,'resolution_rate',done::numeric/nullif(total,0),
    'customers',(select count(*) from public.memberships where workspace_id=w and role='customer'),
    'messages',(select count(*) from public.messages where workspace_id=w),
    'documents',(select count(*) from public.documents where workspace_id=w),
    'monthly_questions',coalesce((select questions from support.usage where workspace_id=w and month=date_trunc('month',now())::date),0),
    'plan',case when support.pro(w) then 'pro' else 'free' end);
 elsif op='customers' then
   select jsonb_agg(x) into result from (select u.id,u.email from public.memberships m join auth.users u on u.id=m.user_id
    where m.workspace_id=w and m.role='customer' order by u.id limit 100 offset skip_rows) x;
 elsif op='conversations' then
   select jsonb_agg(x) into result from (select message_id,customer_id,guest_id,question,text,mode,created_at
    from public.messages where workspace_id=w order by created_at desc,message_id limit 100 offset skip_rows) x;
 else raise insufficient_privilege; end if;
 return coalesce(result,'[]');
end $$;
revoke all on function public.operations(uuid,uuid,text,jsonb),public.reserve_question(uuid,uuid) from public,anon,authenticated;
grant execute on function public.operations(uuid,uuid,text,jsonb),public.reserve_question(uuid,uuid) to service_role;
notify pgrst,'reload schema';
