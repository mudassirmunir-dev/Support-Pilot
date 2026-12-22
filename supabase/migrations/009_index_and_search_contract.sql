-- Use the document ID allocated before indexing and return citation metadata.
drop function public.save_indexed_document(uuid, uuid, text, jsonb);
drop function public.search_workspace_chunks(uuid, uuid, jsonb);

create function public.save_indexed_document(
    p_user_id uuid, p_workspace_id uuid, p_filename text, p_chunks jsonb, p_document_id uuid
)
returns jsonb
language plpgsql
set search_path = ''
as $$
declare
    saved_id uuid;
begin
    if not exists (
        select 1 from public.memberships
        where user_id = p_user_id
          and workspace_id = p_workspace_id
          and role = 'owner'
    ) then
        raise insufficient_privilege using message = 'Workspace owner required';
    end if;

    if p_chunks is null or jsonb_array_length(p_chunks) = 0 then
        raise invalid_parameter_value using message = 'At least one chunk required';
    end if;

    insert into public.documents (id, workspace_id, filename, status)
    values (p_document_id, p_workspace_id, p_filename, 'indexed')
    returning id into saved_id;

    insert into public.chunks (workspace_id, document_id, page_number, content, embedding)
    select p_workspace_id, saved_id, c.page_number, c.content,
           (c.embedding::text)::extensions.vector(384)
    from jsonb_to_recordset(p_chunks)
        as c(page_number integer, content text, embedding jsonb);

    return jsonb_build_object('id', saved_id, 'filename', p_filename, 'status', 'indexed');
end;
$$;

revoke all on function public.save_indexed_document(uuid, uuid, text, jsonb, uuid)
    from public, anon, authenticated;
grant execute on function public.save_indexed_document(uuid, uuid, text, jsonb, uuid)
    to service_role;

create function public.search_workspace_chunks(
    p_user_id uuid,
    p_workspace_id uuid,
    p_query jsonb
)
returns table (workspace_id uuid, document_id uuid, filename text,
               page_number integer, content text, score double precision)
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
    select c.workspace_id, c.document_id, d.filename, c.page_number, c.content,
           1 - (c.embedding operator(extensions.<=>) query_embedding) as score
    from public.chunks as c
    join public.documents as d
        on d.workspace_id = c.workspace_id
        and d.id = c.document_id
    where c.workspace_id = p_workspace_id
      and d.status = 'indexed'
    order by score desc nulls last, c.id
    limit 3;
end;
$$;

revoke all on function public.search_workspace_chunks(uuid, uuid, jsonb)
    from public, anon, authenticated;

grant execute on function public.search_workspace_chunks(uuid, uuid, jsonb)
    to service_role;
