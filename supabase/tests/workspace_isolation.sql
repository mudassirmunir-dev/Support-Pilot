-- Run with psql as local postgres. All fixtures disappear on rollback.
begin;
insert into auth.users (id) values
    ('10000000-0000-4000-8000-000000000001'),
    ('10000000-0000-4000-8000-000000000002');

set local role authenticated;
set local request.jwt.claim.sub = '10000000-0000-4000-8000-000000000001';
select public.create_workspace('Test North');
do $$
begin
    if not exists (select from public.workspaces w join public.memberships m
                   on w.id = m.workspace_id where w.created_by = auth.uid()
                   and m.user_id = auth.uid() and m.role = 'owner') then
        raise exception 'Missing owner membership';
    end if;
end;
$$;

set local request.jwt.claim.sub = '10000000-0000-4000-8000-000000000002';
do $$
begin
    if exists (select from public.workspaces) or exists (select from public.memberships) then
        raise exception 'Unrelated account can read private rows';
    end if;
end;
$$;

reset role;
insert into public.memberships (workspace_id, user_id, role)
    select id, auth.uid(), 'customer' from public.workspaces
    where created_by = '10000000-0000-4000-8000-000000000001';
set local role authenticated;
do $$
begin
    if (select count(*) from public.workspaces) <> 1
        or (select count(*) from public.memberships) <> 1 then
        raise exception 'Customer membership visibility failed';
    end if;
    begin
        update public.memberships set role = 'owner' where user_id = auth.uid();
        raise exception 'Customer allowed to update roles';
    exception when insufficient_privilege then null;
    end;
    if has_table_privilege('anon', 'public.workspaces', 'select')
        or has_table_privilege('anon', 'public.memberships', 'select')
        or has_function_privilege('anon', 'public.create_workspace(text)', 'execute') then
        raise exception 'Anonymous access allowed';
    end if;
end;
$$;
rollback;
