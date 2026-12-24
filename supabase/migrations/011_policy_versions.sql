-- A document UUID identifies one immutable version. No storage of retired vectors.
alter table public.documents add column content_hash text;
create unique index documents_active_content
    on public.documents(workspace_id, filename, content_hash) where content_hash is not null;

create function public.publish_policy(
    p_user_id uuid, p_workspace_id uuid, p_filename text, p_chunks jsonb,
    p_document_id uuid, p_hash text, p_previous uuid
) returns jsonb language plpgsql set search_path = '' as $$
declare
    current_id uuid;
    saved jsonb;
begin
    -- Serialize competing publishers per workspace, including duplicate retries.
    perform 1 from public.workspaces where id = p_workspace_id for update;
    perform 1 from public.memberships where workspace_id = p_workspace_id
        and user_id = p_user_id and role = 'owner' for share;
    if not found then raise insufficient_privilege; end if;
    if p_hash is null or p_hash !~ '^[0-9a-f]{64}$' then
        raise invalid_parameter_value;
    end if;

    select id into current_id from public.documents
        where workspace_id = p_workspace_id and filename = p_filename and content_hash = p_hash;
    if current_id is not null then
        if p_previous is not null and p_previous <> current_id and exists (
            select from public.documents where id = p_previous and workspace_id = p_workspace_id
        ) then raise sqlstate 'PT409' using message = 'Duplicate policy'; end if;
        return jsonb_build_object('id', current_id, 'filename', p_filename, 'status', 'indexed');
    end if;
    if p_previous is not null then
        delete from public.documents where workspace_id = p_workspace_id and id = p_previous;
        if not found then raise sqlstate 'PT409' using message = 'Version changed'; end if;
    elsif exists (select from public.documents where workspace_id = p_workspace_id and filename = p_filename) then
        raise sqlstate 'PT409' using message = 'Use explicit replacement';
    end if;
    saved := public.save_indexed_document(p_user_id, p_workspace_id, p_filename, p_chunks, p_document_id);
    update public.documents set content_hash = p_hash where id = p_document_id;
    return saved;
end;
$$;

create function public.remove_policy(p_user_id uuid, p_workspace_id uuid, p_document_id uuid)
returns jsonb language plpgsql set search_path = '' as $$
begin
    perform 1 from public.memberships where workspace_id = p_workspace_id
        and user_id = p_user_id and role = 'owner' for share;
    if not found then raise insufficient_privilege; end if;
    delete from public.documents where workspace_id = p_workspace_id and id = p_document_id;
    return jsonb_build_object('removed', found);
end;
$$;

create function public.check_policy_source() returns trigger
language plpgsql set search_path = '' as $$
declare src jsonb;
begin
    if new.mode in ('answer','excerpt') then
        if jsonb_array_length(new.sources) <> 1 then raise invalid_parameter_value; end if;
        src := new.sources->0;
        perform 1 from public.documents d join public.chunks c on c.document_id = d.id
          and c.workspace_id = d.workspace_id
          where d.workspace_id = new.workspace_id and d.id = (src->>'version')::uuid
          and d.status = 'indexed' and d.filename = src->>'file'
          and c.page_number = (src->>'page')::integer
          and length(src->>'excerpt') > 0 and strpos(c.content, src->>'excerpt') > 0
          for share of d;
        if not found then raise sqlstate 'PT409' using message = 'Policy changed. Ask again.'; end if;
    end if;
    return new;
end;
$$;
create trigger check_policy_source before insert on public.messages
    for each row execute function public.check_policy_source();

revoke all on function public.publish_policy(uuid,uuid,text,jsonb,uuid,text,uuid),
    public.remove_policy(uuid,uuid,uuid), public.check_policy_source() from public, anon, authenticated;
grant execute on function public.publish_policy(uuid,uuid,text,jsonb,uuid,text,uuid),
    public.remove_policy(uuid,uuid,uuid) to service_role;
