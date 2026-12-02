-- Snapshot das funções de créditos aplicadas no projeto mrxbfcgvvczwxeonromi (lidas em 2026-10-14).
-- Serve para auditoria e revisão no repositório. As migrações originais foram aplicadas direto no
-- Supabase: contas_planos_creditos_v1 (20261013183310) e planos_limites_v2 (20261013191128).
-- Regras: spend_credit e refund_credit só devem ser executadas pela service role (servidor).

create or replace function public.studio_today() returns date
 language sql stable set search_path to ''
as $$ select (now() at time zone 'America/Sao_Paulo')::date $$;

create or replace function public.my_credits() returns table(tier text, available integer)
 language sql stable set search_path to ''
as $$
  select t.tier,
         coalesce(sum(c.amount) filter (where c.grant_day = public.studio_today()), 0)::int
  from (values ('advanced'),('medium'),('free')) as t(tier)
  left join public.credit_entries c on c.owner_id = (select auth.uid()) and c.tier = t.tier
  group by t.tier
  order by case t.tier when 'advanced' then 1 when 'medium' then 2 else 3 end
$$;

create or replace function public.claim_daily_credits() returns table(tier text, available integer)
 language plpgsql security definer set search_path to ''
as $$
declare
  uid uuid := auth.uid();
  today date := public.studio_today();
  p public.profiles;
  pl public.plans;
begin
  if uid is null then raise exception 'not_authenticated' using errcode = '28000'; end if;
  if not exists (select 1 from auth.users u where u.id = uid and u.email_confirmed_at is not null) then
    raise exception 'email_not_verified' using errcode = '42501';
  end if;
  select * into p from public.profiles where id = uid;
  if not found then raise exception 'no_profile' using errcode = 'P0002'; end if;
  select * into pl from public.plans where id = p.plan_id;
  perform pg_advisory_xact_lock(hashtext(uid::text));
  insert into public.credit_entries (owner_id, kind, tier, amount, grant_day) values
    (uid, 'daily_grant', 'advanced', 1, today),
    (uid, 'daily_grant', 'medium', 1, today),
    (uid, 'daily_grant', 'free', 1, today)
  on conflict do nothing;
  if pl.daily_bonus > 0 then
    insert into public.credit_entries (owner_id, kind, tier, amount, grant_day)
    values (uid, 'plan_bonus', pl.id, pl.daily_bonus, today)
    on conflict do nothing;
  end if;
  return query select * from public.my_credits();
end $$;

create or replace function public.spend_credit(p_owner uuid, p_job uuid) returns text
 language plpgsql security definer set search_path to ''
as $$
declare
  today date := public.studio_today();
  t text;
  bal int;
  used text;
begin
  perform pg_advisory_xact_lock(hashtext(p_owner::text));
  select c.tier into used from public.credit_entries c where c.job_id = p_job and c.kind = 'spend' and c.owner_id = p_owner;
  if found then return used; end if;
  foreach t in array array['advanced','medium','free'] loop
    select coalesce(sum(c.amount), 0) into bal
    from public.credit_entries c where c.owner_id = p_owner and c.tier = t and c.grant_day = today;
    if bal > 0 then
      insert into public.credit_entries (owner_id, kind, tier, amount, grant_day, job_id)
      values (p_owner, 'spend', t, -1, today, p_job);
      return t;
    end if;
  end loop;
  raise exception 'no_credits' using errcode = 'P0001';
end $$;

create or replace function public.refund_credit(p_owner uuid, p_job uuid) returns boolean
 language plpgsql security definer set search_path to ''
as $$
declare s public.credit_entries;
begin
  perform pg_advisory_xact_lock(hashtext(p_owner::text));
  select * into s from public.credit_entries where job_id = p_job and kind = 'spend' and owner_id = p_owner;
  if not found then return false; end if;
  insert into public.credit_entries (owner_id, kind, tier, amount, grant_day, job_id)
  values (s.owner_id, 'refund', s.tier, 1, s.grant_day, p_job)
  on conflict do nothing;
  return found;
end $$;

-- PENDENTE: ainda não aplicado no Supabase (a aplicação foi negada em 2026-10-14). Aplicar com apply_migration.
create index if not exists profiles_plan_id_idx on public.profiles (plan_id);
