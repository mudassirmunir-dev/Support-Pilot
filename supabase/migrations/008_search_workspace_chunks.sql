create function public.search_workspace_chunks(
    p_user_id uuid,
    p_workspace_id uuid,
    p_query jsonb
)
returns table (filename text, page_number integer, content text)
language plpgsql
stable
set search_path = ''
as $$
declare
    query_embedding extensions.vector(384);
begin
    if not exists (
        select 1
        from public.memberships as m
        where m.user_id = p_user_id
          and m.workspace_id = p_workspace_id
    ) then
        raise insufficient_privilege using message = 'Workspace access denied';
    end if;

    query_embedding := (p_query::text)::extensions.vector(384);

    return query
    select d.filename, c.page_number, c.content
    from public.chunks as c
    join public.documents as d
        on d.workspace_id = c.workspace_id
        and d.id = c.document_id
    where c.workspace_id = p_workspace_id
      and d.status = 'indexed'
    order by c.embedding operator(extensions.<=>) query_embedding, c.id
    limit 3;
end;
$$;

revoke all on function public.search_workspace_chunks(uuid, uuid, jsonb)
    from public, anon, authenticated;

grant execute on function public.search_workspace_chunks(uuid, uuid, jsonb)
    to service_role;