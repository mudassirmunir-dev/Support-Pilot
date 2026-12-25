-- Private state is only reachable through backend-authorized operations.
create schema support;
revoke all on schema support from public, anon, authenticated;
create table support.audit (
 id bigint generated always as identity primary key, actor uuid, workspace_id uuid,
 action text not null, target text, created_at timestamptz default now()
);
create table support.outbox (
 id uuid primary key default gen_random_uuid(), kind text not null, recipient text not null,
 resource uuid not null, dedup text unique not null, attempts int default 0,
 next_attempt timestamptz default now(), delivered timestamptz, created_at timestamptz default now()
);
create table support.invites (
 id uuid primary key default gen_random_uuid(), workspace_id uuid references public.workspaces on delete cascade,
 email text not null, digest text unique not null, expires timestamptz not null,
 unique(workspace_id,email)
);
create table support.portals (
 workspace_id uuid primary key references public.workspaces on delete cascade,
 slug text unique not null, config jsonb not null, published boolean not null,
 revision uuid not null default gen_random_uuid()
);
create table support.selection (
 workspace_id uuid references support.portals on delete cascade, document_id uuid,
 primary key(workspace_id,document_id),
 foreign key(workspace_id,document_id) references public.documents(workspace_id,id) on delete cascade
);
create table support.guests (
 id uuid primary key default gen_random_uuid(), workspace_id uuid references support.portals on delete cascade,
 digest text unique not null, revision uuid not null, origin text not null,
 expires timestamptz default now()+interval '30 minutes', unique(workspace_id,id)
);

-- Provision only a business signup, never an invited customer or an unverified email.
create function support.onboard() returns trigger language plpgsql security definer set search_path='' as $$
declare w uuid; business text := left(btrim(new.raw_user_meta_data->>'business_name'),100);
begin
 if new.email_confirmed_at is null or coalesce(business,'')='' then return new; end if;
 if tg_op='UPDATE' and old.email_confirmed_at is not null then return new; end if;
 if exists(select from public.workspaces where created_by=new.id) then return new; end if;
 insert into public.workspaces(name,created_by) values(business,new.id) returning id into w;
 insert into public.memberships values(w,new.id,'owner');
 return new;
end $$;
create trigger verified_business after insert or update of email_confirmed_at on auth.users
 for each row execute function support.onboard();

create function public.business_action(actor uuid, w uuid, op text, data jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare inv support.invites; target uuid := (data->>'id')::uuid; mail text;
 result jsonb; creator uuid;
begin
 select lower(email) into mail from auth.users where id=actor and email_confirmed_at is not null;
 if mail is null then raise insufficient_privilege; end if;
 if op in ('preview','accept') then
   select * into inv from support.invites where digest=data->>'digest' and email=mail and expires>now() for update;
   if not found then raise insufficient_privilege; end if;
   if op='accept' then
     insert into public.memberships values(inv.workspace_id,actor,'customer') on conflict do nothing;
     delete from support.invites where id=inv.id;
     insert into support.audit(actor,workspace_id,action) values(actor,inv.workspace_id,op);
   end if;
   return (select jsonb_build_object('workspace_name',name,'workspace_id',id) from public.workspaces where id=inv.workspace_id);
 end if;
 select created_by into creator from public.workspaces where id=w for update;
 if not exists(select from public.memberships where workspace_id=w and user_id=actor and role='owner')
 then raise insufficient_privilege; end if;
 if op='members' then
   return (select coalesce(jsonb_agg(x),'[]') from (
     select m.user_id id,u.email,'active' status,m.role from public.memberships m join auth.users u on u.id=m.user_id
       where m.workspace_id=w and m.user_id<>creator and m.user_id<>actor
     union all select id,email,'pending','customer' from support.invites where workspace_id=w and expires>now()
   ) x);
 elsif op in ('invite','resend') then
   if op='invite' then mail:=lower(data->>'email');
   else select email into mail from support.invites where id=target and workspace_id=w;
   end if;
   if mail is null then raise insufficient_privilege; end if;
   if exists(select from public.memberships m join auth.users u on u.id=m.user_id where m.workspace_id=w and lower(u.email)=mail)
   then raise sqlstate 'PT409' using message='Already a member'; end if;
   insert into support.invites(workspace_id,email,digest,expires) values(w,mail,data->>'digest',now()+interval '48 hours')
    on conflict(workspace_id,email) do update set digest=excluded.digest,expires=excluded.expires returning * into inv;
   insert into support.outbox(id,kind,recipient,resource,dedup)
    values((data->>'job')::uuid,'invite',mail,inv.id,data->>'digest');
 elsif op='revoke' then
   delete from support.invites where id=target and workspace_id=w;
   if not found then raise insufficient_privilege; end if;
 elsif op in ('remove','role') then
   if target in (actor,creator) or (actor<>creator and (op='role' or exists(
     select from public.memberships where workspace_id=w and user_id=target and role='owner'
   ))) then raise insufficient_privilege; end if;
   if op='remove' then delete from public.memberships where workspace_id=w and user_id=target;
   else update public.memberships set role=data->>'role' where workspace_id=w and user_id=target; end if;
   if not found then raise insufficient_privilege; end if;
 elsif op='settings' then
   return coalesce((select config || jsonb_build_object('slug',slug,'published',published,'documents',
    (select coalesce(jsonb_agg(document_id),'[]') from support.selection where workspace_id=w))
    from support.portals where workspace_id=w),'{}');
 elsif op='configure' then
   insert into support.portals(workspace_id,slug,config,published)
   values(w,data->>'slug',data-'slug'-'published'-'documents',(data->>'published')::boolean)
   on conflict(workspace_id) do update set slug=excluded.slug,config=excluded.config,published=excluded.published,revision=gen_random_uuid();
   delete from support.selection where workspace_id=w;
   insert into support.selection select w,value::uuid from jsonb_array_elements_text(data->'documents');
 else raise insufficient_privilege; end if;
 insert into support.audit(actor,workspace_id,action,target) values(actor,w,op,target::text);
 return jsonb_build_object('ok',true);
exception when foreign_key_violation then raise insufficient_privilege;
end $$;
revoke all on function public.business_action(uuid,uuid,text,jsonb) from public,anon,authenticated;
grant execute on function public.business_action(uuid,uuid,text,jsonb) to service_role;
