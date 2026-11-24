begin;
do $$
declare person uuid:=gen_random_uuid(); unconfirmed uuid:=gen_random_uuid(); r jsonb; r2 jsonb; denied boolean:=false;
begin
 insert into auth.users(id,email,email_confirmed_at) values(person,'planner-test-'||person||'@example.invalid',now());
 insert into auth.users(id,email) values(unconfirmed,'planner-unconfirmed-'||unconfirmed||'@example.invalid');
 perform set_config('role','service_role',true);
 begin perform public.routine_redeem_access_code(unconfirmed,'PLANNER6');exception when others then if sqlerrm='Sign in with a confirmed email first.' then denied:=true;else raise;end if;end;
 if not denied then raise exception 'Unconfirmed user redeemed';end if;denied:=false;
 r:=public.routine_redeem_access_code(person,' planner6 ');
 if r->'access'->>'plan'<>'family' or (r->>'expiresAt')::timestamptz<>((now() at time zone 'UTC')+interval '6 months') at time zone 'UTC' then raise exception 'Grant or expiry incorrect';end if;
 r2:=public.routine_redeem_access_code(person,'PLANNER6');
 if not (r2->>'alreadyRedeemed')::boolean or r2->>'expiresAt'<>r->>'expiresAt' or (select count(*) from public.routine_account_grants where user_id=person)<>1 then raise exception 'Repeated redemption extended access';end if;
 update public.routine_account_grants set expires_at=now()-interval '1 day' where user_id=person;
 if routines_private.beta_access(person)->>'plan'<>'free' then raise exception 'Expired grant still active';end if;
 perform public.routine_redeem_access_code(person,'PLANNER6');
 if routines_private.beta_access(person)->>'plan'<>'free' then raise exception 'Expired code reused';end if;
 begin perform public.routine_redeem_access_code(null,'PLANNER6');exception when others then denied:=true;end;
 if not denied then raise exception 'Anonymous redemption allowed';end if;
 if has_function_privilege('authenticated','public.routine_redeem_access_code(uuid,text)','execute') or has_function_privilege('authenticated','routines_private.access_code_account_confirmed(uuid)','execute') or has_table_privilege('authenticated','public.routine_access_redemptions','select') then raise exception 'Browser privileges exposed';end if;
end;$$;
rollback;
select 'Verified as service_role: confirmed accounts only, six calendar months, one redemption, expiry and permissions; all test data rolled back' as result;
