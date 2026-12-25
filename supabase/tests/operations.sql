-- Exercise quota boundaries, webhook replay and expiry without calling a payment network.
begin;
do $$
declare a uuid:=gen_random_uuid(); w uuid; payload jsonb; sub text:=gen_random_uuid()::text;
begin
 insert into auth.users(id) values(a);
 insert into public.workspaces(name,created_by) values('Fixture',a) returning id into w;
 insert into public.memberships values(w,a,'owner');
 if public.plan_catalog() <> '{"free":{"documents":5,"monthly_requests":100},"pro":{"documents":100,"monthly_requests":5000}}'::jsonb
 then raise exception 'catalog drift'; end if;
 insert into public.documents(workspace_id,filename) select w,'doc'||i from generate_series(1,5) i;
 begin
   insert into public.documents(workspace_id,filename) values(w,'sixth');
   raise exception 'free document limit exceeded';
 exception when sqlstate 'PT429' then null; end;
 for i in 1..100 loop perform public.reserve_question(w,null); end loop;
 begin
  perform public.reserve_question(w,null);
  raise exception 'free quota exceeded';
 exception when sqlstate 'PT429' then null; end;
 if has_function_privilege('authenticated','public.begin_ai(uuid,uuid,text,uuid)','execute')
    or has_function_privilege('anon','public.finish_ai(uuid,uuid,uuid,text,jsonb,jsonb)','execute')
    or has_function_privilege('authenticated','public.ai_summary(uuid,uuid)','execute') then
   raise exception 'AI service functions exposed'; end if;
 if has_function_privilege('authenticated','public.website_ready(uuid,uuid,text,text[])','execute')
    or has_function_privilege('anon','public.website_ready(uuid,uuid,text,text[])','execute') then
   raise exception 'website readiness exposed directly'; end if;
 if public.website_ready(w,a,'https://fixture.example',array['a','b','c']) then
   raise exception 'unpublished workspace marked ready'; end if;
 if has_function_privilege('authenticated','public.platform_usage(integer)','execute')
    or has_function_privilege('anon','public.platform_usage(integer)','execute') then
   raise exception 'usage exposed directly';
 end if;
 if not (public.platform_usage() @> jsonb_build_array(jsonb_build_object('workspace_id',w,'questions',100))) then
   raise exception 'usage count mismatch';
 end if;
 payload:=jsonb_build_object('subscription',sub,'event',gen_random_uuid(),'status','active',
   'created',10,'until',floor(extract(epoch from now()))+3600,'ending',false);
 perform public.operations(null,w,'webhook',payload);
 if not (public.operations(null,w,'webhook',payload)->>'duplicate')::boolean then raise exception 'duplicate'; end if;
 perform public.reserve_question(w,null);
 insert into public.documents(workspace_id,filename) select w,'doc'||i from generate_series(6,100) i;
 begin
   insert into public.documents(workspace_id,filename) values(w,'extra');
   raise exception 'pro document limit exceeded';
 exception when sqlstate 'PT429' then null; end;
 update support.usage set questions=4999 where workspace_id=w;
 perform public.reserve_question(w,null);
 begin
   perform public.reserve_question(w,null);
   raise exception 'pro request limit exceeded';
 exception when sqlstate 'PT429' then null; end;
 perform public.operations(null,w,'webhook',payload||jsonb_build_object('event',gen_random_uuid(),'created',12,'ending',true));
 if not support.pro(w) then raise exception 'lost paid time'; end if;
 update support.subscriptions set paid_until=now()-interval '1 second' where workspace_id=w;
 if support.pro(w) then raise exception 'expired access'; end if;
 perform public.operations(null,w,'webhook',payload||jsonb_build_object('event',gen_random_uuid(),'created',20,'status','canceled'));
 perform public.operations(null,w,'webhook',payload||jsonb_build_object('event',gen_random_uuid(),'created',11));
 if support.pro(w) then raise exception 'old event restored access'; end if;
 if has_function_privilege('authenticated','public.operations(uuid,uuid,text,jsonb)','execute') then
  raise exception 'admin RPC available directly'; end if;
end $$;
do $$
declare w uuid; a uuid:=gen_random_uuid(); handle text:=gen_random_uuid()::text;
 ctx jsonb:=jsonb_build_object('digest',gen_random_uuid(),'origin','https://demo.example','ip','fixture');
 job uuid:=gen_random_uuid();
begin
 insert into auth.users(id) values(a);
 insert into public.workspaces(name,created_by) values('Expiry fixture',a) returning id into w;
 insert into support.portals(workspace_id,slug,config,published)
 values(w,handle,'{"origins":["https://demo.example"],"escalation":true}',true);
 perform public.portal_action(handle,'start',ctx);
 for i in 1..12 loop perform public.portal_action(handle,'ask',ctx); end loop;
 begin
   perform public.portal_action(handle,'ask',ctx);
   raise exception 'question throttle failed';
 exception when sqlstate 'PT429' then null; end;
 update support.guests set expires=now()-interval '1 second' where workspace_id=w;
   begin
     perform public.portal_action(handle,'contact',ctx||'{"email":"test@example.com","question":"Hello"}'::jsonb);
     raise exception 'expired guest sent contact';
   exception when insufficient_privilege then null; end;
 insert into support.outbox(id,kind,recipient,resource,dedup,created_at)
 values(job,'opened','test@example.com',job,job::text,now()-interval '49 hours');
 begin
   perform public.mail_action('track',jsonb_build_object('id',job));
   raise exception 'expired mail link allowed';
 exception when insufficient_privilege then null; end;
end $$;
rollback;
