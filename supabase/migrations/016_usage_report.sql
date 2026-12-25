-- The API verifies the platform administrator before calling this aggregate.
create function public.platform_usage(skip_rows integer default 0)
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(report order by report.month desc, report.workspace_id), '[]'::jsonb)
  from (
    select u.month, u.workspace_id, w.name, u.questions
    from support.usage u join public.workspaces w on w.id = u.workspace_id
    order by u.month desc, u.workspace_id
    limit 100 offset skip_rows
  ) report;
$$;
revoke all on function public.platform_usage(integer) from public, anon, authenticated;
grant execute on function public.platform_usage(integer) to service_role;
notify pgrst, 'reload schema';
