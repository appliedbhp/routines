begin;
create table public.routine_access_codes(code text primary key,enabled boolean not null default true,plan text not null check(plan='family'),months integer not null check(months between 1 and 24));
create table public.routine_access_redemptions(user_id uuid not null references auth.users(id),code text not null references public.routine_access_codes(code),grant_id uuid not null references public.routine_account_grants(id),redeemed_at timestamptz not null default now(),primary key(user_id,code));
alter table public.routine_access_codes enable row level security;
alter table public.routine_access_redemptions enable row level security;
revoke all on public.routine_access_codes,public.routine_access_redemptions from public,anon,authenticated;
grant all on public.routine_access_codes,public.routine_access_redemptions to service_role;
create index on public.routine_access_redemptions(code);
create index on public.routine_access_redemptions(grant_id);
insert into public.routine_access_codes(code,plan,months) values('PLANNER6','family',6);
create function public.routine_redeem_access_code(caller uuid,code_input text) returns jsonb language plpgsql set search_path='' as $$
declare offer public.routine_access_codes; existing public.routine_access_redemptions; ident uuid; until_at timestamptz;
begin
 if caller is null or not exists(select 1 from auth.users where id=caller and email_confirmed_at is not null and not coalesce(is_anonymous,false)) then raise exception 'Sign in with a confirmed email first.';end if;
 -- Serialize per account so concurrent requests cannot create duplicate grants.
 perform 1 from auth.users where id=caller for update;
 select * into offer from public.routine_access_codes where code=upper(trim(code_input));
 if offer.code is null then raise exception 'Enter a valid access code.';end if;
 select * into existing from public.routine_access_redemptions where user_id=caller and code=offer.code;
 if existing.user_id is not null then
 select expires_at into until_at from public.routine_account_grants where id=existing.grant_id;
 return jsonb_build_object('alreadyRedeemed',true,'expiresAt',until_at,'access',routines_private.beta_access(caller));
 end if;
 if not offer.enabled then raise exception 'This access code is no longer available.';end if;
 if (routines_private.beta_access(caller)->>'reviewedFree')::boolean then raise exception 'Please contact support to restore access after your reviewed downgrade.';end if;
 ident:=gen_random_uuid();until_at:=((now() at time zone 'UTC')+make_interval(months=>offer.months)) at time zone 'UTC';
 insert into public.routine_account_grants(id,user_id,plan,expires_at,reason) values(ident,caller,offer.plan,until_at,'Planner purchase · '||offer.code);
 insert into public.routine_access_redemptions(user_id,code,grant_id) values(caller,offer.code,ident);
 return jsonb_build_object('alreadyRedeemed',false,'expiresAt',until_at,'access',routines_private.beta_access(caller));
end;$$;
revoke all on function public.routine_redeem_access_code(uuid,text) from public,anon,authenticated;
grant execute on function public.routine_redeem_access_code(uuid,text) to service_role;
commit;
