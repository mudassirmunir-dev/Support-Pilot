-- Exercise quota boundaries, webhook replay and expiry without calling a payment network.
begin;
do $$
declare a uuid:=gen_random_uuid(); w uuid; payload jsonb; sub text:=gen_random_uuid()::text;
begin
 insert into auth.users(id) values(a);
 insert into public.workspaces(name,created_by) values('Fixture',a) returning id into w;
 insert into public.memberships values(w,a,'owner');
 for i in 1..100 loop perform public.reserve_question(w,null); end loop;
 begin
  perform public.reserve_question(w,null);
  raise exception 'free quota exceeded';
 exception when sqlstate 'PT429' then null; end;
 if has_function_privilege('authenticated','public.begin_ai(uuid,uuid,text,uuid)','execute')
    or has_function_privilege('anon','public.finish_ai(uuid,uuid,uuid,text,jsonb,jsonb)','execute')
    or has_function_privilege('authenticated','public.ai_summary(uuid,uuid)','execute') then
   raise exception 'AI service functions exposed'; end if;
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
 perform public.operations(null,w,'webhook',payload||jsonb_build_object('event',gen_random_uuid(),'created',20,'status','canceled'));
 perform public.operations(null,w,'webhook',payload||jsonb_build_object('event',gen_random_uuid(),'created',11));
 if support.pro(w) then raise exception 'old event restored access'; end if;
 if has_function_privilege('authenticated','public.operations(uuid,uuid,text,jsonb)','execute') then
  raise exception 'admin RPC available directly'; end if;
end $$;
rollback;
