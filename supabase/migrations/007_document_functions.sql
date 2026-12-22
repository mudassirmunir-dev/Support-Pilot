create function public.save_indexed_document(
    p_user_id uuid, p_workspace_id uuid, p_filename text, p_chunks jsonb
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

    insert into public.documents (workspace_id, filename, status)
    values (p_workspace_id, p_filename, 'indexed')
    returning id into saved_id;

    insert into public.chunks (workspace_id, document_id, page_number, content, embedding)
    select p_workspace_id, saved_id, c.page_number, c.content,
           (c.embedding::text)::extensions.vector(384)
    from jsonb_to_recordset(p_chunks)
        as c(page_number integer, content text, embedding jsonb);

    return jsonb_build_object('id', saved_id, 'filename', p_filename, 'status', 'indexed');
end;
$$;

revoke all on function public.save_indexed_document(uuid, uuid, text, jsonb)
    from public, anon, authenticated;
grant execute on function public.save_indexed_document(uuid, uuid, text, jsonb)
    to service_role;