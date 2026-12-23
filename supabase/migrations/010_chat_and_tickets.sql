create table public.messages (
    message_id uuid primary key default gen_random_uuid(),
    workspace_id uuid not null,
    customer_id uuid not null,
    question text not null check (btrim(question) <> ''),
    mode text not null check (mode in ('answer','excerpt','escalate')),
    text text not null,
    sources jsonb not null check (jsonb_typeof(sources) = 'array'),
    created_at timestamptz not null default now(),
    unique (workspace_id, customer_id, message_id),
    foreign key (workspace_id, customer_id)
        references public.memberships(workspace_id, user_id) on delete cascade
);

create table public.tickets (
    id uuid primary key default gen_random_uuid(),
    workspace_id uuid not null,
    customer_id uuid not null,
    message_id uuid not null unique,
    question text not null,
    status text not null default 'Open',
    reply text,
    created_at timestamptz not null default now(),
    foreign key (workspace_id, customer_id, message_id)
        references public.messages(workspace_id, customer_id, message_id) on delete cascade,
    check ((status = 'Open' and reply is null) or
           (status = 'Resolved' and reply is not null and btrim(reply) <> ''))
);

alter table public.messages enable row level security;
alter table public.tickets enable row level security;
revoke all on public.messages, public.tickets from public, anon, authenticated;
grant select on public.messages, public.tickets to authenticated;

create policy private_history on public.messages for select to authenticated
using (customer_id = (select auth.uid()) and exists (
    select 1 from public.memberships m where m.workspace_id = messages.workspace_id
    and m.user_id = (select auth.uid()) and m.role = 'customer'
));

create policy visible_tickets on public.tickets for select to authenticated
using (exists (
    select 1 from public.memberships m where m.workspace_id = tickets.workspace_id
    and m.user_id = (select auth.uid())
    and (m.role = 'owner' or tickets.customer_id = m.user_id)
));

-- Only the backend may persist the result produced by the AI pipeline.
create function public.save_chat(p_workspace uuid, p_customer uuid, p_question text, p_result jsonb)
returns jsonb language plpgsql set search_path = '' as $$
declare saved public.messages;
begin
    if not exists (select 1 from public.memberships where workspace_id = p_workspace
                   and user_id = p_customer and role = 'customer') then
        raise insufficient_privilege using message = 'Customer required';
    end if;
    insert into public.messages(workspace_id, customer_id, question, mode, text, sources)
    values (p_workspace, p_customer, p_question, p_result->>'mode',
            p_result->>'text', p_result->'sources') returning * into saved;
    return to_jsonb(saved) - 'workspace_id' - 'customer_id';
end;
$$;
revoke all on function public.save_chat(uuid,uuid,text,jsonb) from public, anon, authenticated;
grant execute on function public.save_chat(uuid,uuid,text,jsonb) to service_role;

-- Copy the question from the caller's own message. A retry returns the same ticket.
create function public.open_ticket(p_workspace uuid, p_message uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare saved public.tickets;
begin
    insert into public.tickets(workspace_id, customer_id, message_id, question)
    select m.workspace_id, m.customer_id, m.message_id, m.question
    from public.messages m join public.memberships a
        on a.workspace_id = m.workspace_id and a.user_id = m.customer_id
    where m.workspace_id = p_workspace and m.customer_id = auth.uid()
        and m.message_id = p_message and a.role = 'customer'
    on conflict (message_id) do update set question = excluded.question
    returning * into saved;
    if not found then return '{}'::jsonb; end if;
    return to_jsonb(saved) - 'workspace_id' - 'customer_id';
end;
$$;

create function public.resolve_ticket(p_workspace uuid, p_ticket uuid, p_reply text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare saved public.tickets;
begin
    update public.tickets set reply = btrim(p_reply), status = 'Resolved'
    where id = p_ticket and workspace_id = p_workspace and status = 'Open'
    and exists (select 1 from public.memberships where workspace_id = p_workspace
                and user_id = auth.uid() and role = 'owner')
    returning * into saved;
    if not found then return '{}'::jsonb; end if;
    return to_jsonb(saved) - 'workspace_id' - 'customer_id';
end;
$$;
revoke all on function public.open_ticket(uuid,uuid) from public, anon, authenticated;
revoke all on function public.resolve_ticket(uuid,uuid,text) from public, anon, authenticated;
grant execute on function public.open_ticket(uuid,uuid) to authenticated;
grant execute on function public.resolve_ticket(uuid,uuid,text) to authenticated;
