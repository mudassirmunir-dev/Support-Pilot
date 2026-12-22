create table public.documents (
    id uuid primary key default gen_random_uuid(),
    workspace_id uuid not null references public.workspaces(id) on delete cascade,
    filename text not null check (btrim(filename) <> ''),
    status text not null default 'indexed' check (status = 'indexed'),
    created_at timestamptz not null default now(),
    unique (workspace_id, id)
);

create table public.chunks (
    id uuid primary key default gen_random_uuid(),
    workspace_id uuid not null,
    document_id uuid not null,
    page_number integer not null check (page_number >= 1),
    content text not null check (btrim(content) <> ''),
    embedding extensions.vector(384) not null,
    foreign key (workspace_id, document_id)
        references public.documents (workspace_id, id) on delete cascade
);

create index chunks_workspace_document_idx
    on public.chunks (workspace_id, document_id);

alter table public.documents enable row level security;
alter table public.chunks enable row level security;

revoke all on public.documents, public.chunks from public, anon, authenticated;
grant select on public.documents to authenticated;

create policy owners_read_documents on public.documents
    for select to authenticated
    using (
        exists (
            select 1
            from public.memberships as m
            where m.workspace_id = documents.workspace_id
              and m.user_id = (select auth.uid())
              and m.role = 'owner'
        )
    );