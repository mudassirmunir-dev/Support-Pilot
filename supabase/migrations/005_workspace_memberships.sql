create extension if not exists vector with schema extensions;

create table public.workspaces (
    id uuid primary key default gen_random_uuid(),
    name text not null check (btrim(name) <> ''),
    created_by uuid not null references auth.users(id),
    created_at timestamptz not null default now()
);

create table public.memberships (
    workspace_id uuid not null references public.workspaces(id) on delete cascade,
    user_id uuid not null references auth.users(id) on delete cascade,
    role text not null check (role in ('owner', 'customer')),
    primary key (workspace_id, user_id)
);
create index memberships_user_id_idx on public.memberships(user_id);

alter table public.workspaces enable row level security;
alter table public.memberships enable row level security;
revoke all on public.workspaces, public.memberships from public, anon, authenticated;
grant select on public.workspaces, public.memberships to authenticated;

create policy read_own_memberships on public.memberships
    for select to authenticated using (user_id = (select auth.uid()));

create policy read_joined_workspaces on public.workspaces
    for select to authenticated using (
        exists (select 1 from public.memberships m where m.workspace_id = workspaces.id
                and m.user_id = (select auth.uid()))
    );

-- Only this operation can write both rows on behalf of a signed-in user.
create function public.create_workspace(p_name text)
returns public.workspaces
language plpgsql security definer set search_path = ''
as $$
declare
    caller uuid := auth.uid();
    created public.workspaces;
begin
    if caller is null then
        raise exception 'Sign in required' using errcode = '42501';
    end if;
    insert into public.workspaces (name, created_by)
        values (btrim(p_name), caller) returning * into created;
    insert into public.memberships (workspace_id, user_id, role)
        values (created.id, caller, 'owner');
    return created;
end;
$$;
revoke all on function public.create_workspace(text) from public, anon, authenticated;
grant execute on function public.create_workspace(text) to authenticated;
