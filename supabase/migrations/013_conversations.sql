-- Membership revocation must not cascade through conversation history.
alter table public.messages drop constraint messages_workspace_id_customer_id_fkey,
 add foreign key(workspace_id) references public.workspaces on delete cascade,
 add foreign key(customer_id) references auth.users on delete cascade,
 alter customer_id drop not null, add guest_id uuid,
 add foreign key(workspace_id,guest_id) references support.guests(workspace_id,id),
 add check(num_nonnulls(customer_id,guest_id)=1),
 add unique(workspace_id,message_id);
alter table public.tickets alter customer_id drop not null,
 add foreign key(workspace_id,message_id) references public.messages(workspace_id,message_id) on delete cascade,
 add assignee uuid references auth.users on delete set null,
 add events jsonb not null default '[]';
create table support.contacts (
 ticket uuid primary key references public.tickets on delete cascade, email text not null
);
create table support.requests (
 ticket uuid references public.tickets on delete cascade, actor uuid, request_id uuid,
 primary key(ticket,actor,request_id)
);
create function support.notify_ticket(t public.tickets, kind text, event_id uuid)
returns void language sql set search_path='' as $$
 insert into support.outbox(kind,recipient,resource,dedup)
 select kind,email,t.id,event_id::text||':'||email from (
   select u.email from auth.users u join public.memberships m on m.user_id=u.id
    where m.workspace_id=t.workspace_id and u.email_confirmed_at is not null
    and ((m.role='owner' and kind in ('opened','follow_up','reopen','assigned'))
      or (m.role='customer' and u.id=t.customer_id and kind in ('opened','reply','resolved')))
   union select email from support.contacts where ticket=t.id and kind in ('opened','reply','resolved')
 ) recipients on conflict do nothing
$$;
create function support.ticket_change() returns trigger language plpgsql security definer set search_path='' as $$
declare eid uuid:=gen_random_uuid();
begin
 if tg_op='INSERT' then
   if new.customer_id is not null then perform support.notify_ticket(new,'opened',new.id); end if;
 elsif new.status='Resolved' and old.status='Open' then
   new.events:=new.events||jsonb_build_object('id',eid,'action','resolved','author_role','owner','text',new.reply,'created_at',now());
   perform support.notify_ticket(new,'resolved',eid);
 end if;
 return new;
end $$;
create trigger ticket_change before insert or update of status on public.tickets
 for each row execute function support.ticket_change();
update public.tickets set events=jsonb_build_array(jsonb_build_object('id',id,'action','resolved',
 'text',reply,'author_role','owner','created_at',null)) where status='Resolved';

create function public.ticket_action(actor uuid,w uuid,tid uuid,data jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare t public.tickets; r text; a text:=data->>'action'; eid uuid:=gen_random_uuid(); staff uuid;
begin
 select role into r from public.memberships where workspace_id=w and user_id=actor for share;
 select * into t from public.tickets where workspace_id=w and id=tid for update;
 if not found or r is null or (r='customer' and t.customer_id is distinct from actor) then raise insufficient_privilege; end if;
 if a='history' then
   return jsonb_build_object('id',tid,'status',t.status,'events',t.events,'transcript',(
    select jsonb_agg(jsonb_build_object('question',m.question,'text',m.text,'created_at',m.created_at) order by m.created_at,m.message_id)
    from public.messages m join public.messages src on src.message_id=t.message_id
    where m.workspace_id=w and (m.customer_id=src.customer_id or m.guest_id=src.guest_id)
     and m.created_at<=src.created_at));
 end if;
 if (a in ('reply','assigned') and r<>'owner') or (a='follow_up' and r<>'customer')
   or a not in ('reply','follow_up','assigned','reopen') then raise insufficient_privilege; end if;
 insert into support.requests values(tid,actor,(data->>'request_id')::uuid) on conflict do nothing;
 if not found then return jsonb_build_object('id',tid,'events',t.events,'status',t.status); end if;
 if (a='reopen')<>(t.status='Resolved') then raise sqlstate 'PT409' using message='Ticket status changed'; end if;
 staff:=t.assignee;
 if a='assigned' then
   staff:=(data->>'assignee')::uuid;
   if not exists(select from public.memberships where workspace_id=w and user_id=staff and role='owner')
   then raise insufficient_privilege; end if;
 end if;
 update public.tickets set status='Open',reply=null,assignee=staff,events=events||jsonb_build_object(
  'id',eid,'action',a,'text',data->>'text','author_role',r,'created_at',now())
 where id=tid returning * into t;
 perform support.notify_ticket(t,case when r='owner' and a='reopen' then 'reply' else a end,eid);
 insert into support.audit(actor,workspace_id,action,target) values(actor,w,a,tid::text);
 return jsonb_build_object('id',tid,'events',t.events,'status',t.status);
end $$;

create table support.suspended(workspace_id uuid primary key references public.workspaces on delete cascade);
create table support.throttles (bucket text primary key, hits int, until_at timestamptz);
create function support.consume(k text, cap int) returns void language plpgsql set search_path='' as $$
declare n int;
begin
 insert into support.throttles as b values(k,1,now()+interval '1 minute')
 on conflict(bucket) do update set hits=case when b.until_at<=now() then 1 else b.hits+1 end,
 until_at=case when b.until_at<=now() then excluded.until_at else b.until_at end returning hits into n;
 if n>cap then raise sqlstate 'PT429' using message='Slow down'; end if;
end $$;

create function public.portal_action(handle text,op text,data jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare p support.portals; g uuid; w uuid; mid uuid; tid uuid; result jsonb;
begin
 select * into p from support.portals where slug=handle and published for share;
 if not found or exists(select from support.suspended where workspace_id=p.workspace_id) or not (p.config->'origins' ? (data->>'origin')) then raise insufficient_privilege; end if;
 w:=p.workspace_id;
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
   insert into support.contacts values(tid,data->>'email') on conflict do nothing;
   if found then perform support.notify_ticket((select t from public.tickets t where id=tid),'opened',tid); end if;
   return jsonb_build_object('reference',tid);
 else raise insufficient_privilege; end if;
end $$;

create function public.mail_action(op text,data jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare job support.outbox;
begin
 if op='claim' then
   update support.outbox set attempts=attempts+1,next_attempt=now()+interval '1 minute'*power(2,attempts)
    where id=(select id from support.outbox where delivered is null and next_attempt<=now() and attempts<7
     order by created_at for update skip locked limit 1) returning * into job;
   if not found then return '{}'; end if;
   return to_jsonb(job)||jsonb_build_object('guest',exists(select from support.contacts where ticket=job.resource));
 elsif op='sent' then
   update support.outbox set delivered=now() where id=(data->>'id')::uuid;
   return '{}';
 elsif op='track' then
   select * into job from support.outbox where id=(data->>'id')::uuid and created_at>now()-interval '48 hours'
    and kind in ('opened','reply','resolved');
   if not found then raise insufficient_privilege; end if;
   return (select jsonb_build_object('reference',t.id,'question',t.question,'status',t.status,'events',t.events)
    from public.tickets t join support.contacts c on c.ticket=t.id where t.id=job.resource and c.email=job.recipient);
 end if;
 raise insufficient_privilege;
end $$;
revoke all on function public.ticket_action(uuid,uuid,uuid,jsonb),public.portal_action(text,text,jsonb),
 public.mail_action(text,jsonb) from public,anon,authenticated;
grant execute on function public.ticket_action(uuid,uuid,uuid,jsonb),public.portal_action(text,text,jsonb),
 public.mail_action(text,jsonb) to service_role;
