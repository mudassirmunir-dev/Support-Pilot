-- Forward version of the pending website-check migration. Keep 019_guest_inbox and 020_guest_policy_review unchanged.
-- Owner notices must open the signed-in inbox. Only the contact receives a tracking link.
create or replace function public.mail_action(op text,data jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare job support.outbox;
begin
 if op='claim' then
   update support.outbox set attempts=attempts+1,next_attempt=now()+interval '1 minute'*power(2,attempts)
    where id=(select id from support.outbox where delivered is null and next_attempt<=now() and attempts<7
     order by created_at for update skip locked limit 1) returning * into job;
   if not found then return '{}'; end if;
   return to_jsonb(job)||jsonb_build_object('guest',exists(select from support.contacts where ticket=job.resource and email=job.recipient));
 elsif op='sent' then
   update support.outbox set delivered=now() where id=(data->>'id')::uuid;
   return '{}';
 elsif op='track' then
   select * into job from support.outbox where id=(data->>'id')::uuid and created_at>now()-interval '48 hours'
    and kind in ('opened','reply','resolved');
   if not found then raise insufficient_privilege; end if;
   return (select jsonb_build_object('reference',t.id,'question',t.question,'status',t.status,'events',t.events)
    from public.tickets t join support.contacts c on c.ticket=t.id where t.id=job.resource and c.email=job.recipient);
 end if;
 raise insufficient_privilege;
end $$;

-- Read-only release check. No document contents or contact information leave the database.
create or replace function public.website_ready(w uuid, expected_owner uuid, website_origin text, hashes text[])
returns boolean language sql stable security definer set search_path='' as $$
 select cardinality(hashes)=3 and (select count(distinct h) from unnest(hashes) h)=3
 and exists (
   select from support.portals p
   join public.workspaces b on b.id=p.workspace_id
   join public.memberships m on m.workspace_id=b.id and m.user_id=b.created_by
   join auth.users u on u.id=m.user_id
   where b.id=w and b.created_by=expected_owner and m.role='owner' and u.email_confirmed_at is not null
     and p.slug='supportpilot' and p.published and p.config->'origins' ? website_origin
     and p.config->>'escalation'='true'
     and not exists(select from support.suspended where workspace_id=w)
 ) and (select count(*)=3 and count(distinct d.content_hash)=3
               and bool_and(d.status='indexed' and d.content_hash=any(hashes))
        from support.selection s join public.documents d
          on d.workspace_id=s.workspace_id and d.id=s.document_id
        where s.workspace_id=w)
$$;
revoke all on function public.website_ready(uuid,uuid,text,text[]) from public,anon,authenticated;
grant execute on function public.website_ready(uuid,uuid,text,text[]) to service_role;
notify pgrst,'reload schema';
