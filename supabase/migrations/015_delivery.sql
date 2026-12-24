-- Superseded invitations must never be delivered by a delayed worker.
create function support.cancel_invite_mail() returns trigger language plpgsql set search_path='' as $$
begin
 delete from support.outbox where kind='invite' and resource=old.id and delivered is null;
 return null;
end $$;
create trigger cancel_invite_mail after delete or update of digest on support.invites
 for each row execute function support.cancel_invite_mail();

-- Clear assignments when an owner loses access.
create function support.release_assignments() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if old.role='owner' then
  update public.tickets set assignee=null where workspace_id=old.workspace_id and assignee=old.user_id;
 end if;
 return null;
end $$;
create trigger release_assignments after delete or update of role on public.memberships
 for each row execute function support.release_assignments();
create index outbox_due on support.outbox(next_attempt) where delivered is null and attempts<7;
create index messages_by_workspace on public.messages(workspace_id,created_at desc);
create index tickets_by_workspace on public.tickets(workspace_id,created_at desc);
create index guests_by_expiry on support.guests(expires);
create index throttles_expiry on support.throttles(until_at);
create function public.prune_sessions() returns jsonb language plpgsql security definer set search_path='' as $$
begin
 delete from support.throttles where until_at<now();
 delete from support.guests g where expires<now() and not exists(select from public.messages m where m.guest_id=g.id);
 delete from support.invites where expires<now();
 delete from support.outbox where delivered<now()-interval '7 days';
 return '{}';
end $$;
revoke all on function public.prune_sessions() from public,anon,authenticated;
grant execute on function public.prune_sessions() to service_role;
notify pgrst,'reload schema';
