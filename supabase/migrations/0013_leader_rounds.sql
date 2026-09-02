-- 0013_leader_rounds.sql
-- "Who's leading right now?" 5-minute round markets, one independent track
-- each for su-president-2026 and su-gensec-2026. Rounds are ordinary
-- `markets` rows (reusing execute_trade/quote_trade unmodified) tagged
-- category='Live Round', linked to the race they track via parent_market_id
-- so two concurrent tracks don't collide.
--
-- Rollover (resolve the expired round + open the next one) is driven by a
-- scheduled Edge Function (supabase/functions/rollover-leader-round), not a
-- signed-in admin — so unlike resolve_market()/close_market()/void_market()
-- in 0004_resolution.sql, the two functions below have no auth.uid() check.
-- They're locked to service_role instead, the same "no insert/update
-- policies, writes only through a controlled function" convention as the
-- rest of 0005_rls.sql, just gated on role instead of a session check.

alter table public.markets add column parent_market_id uuid references public.markets(id);
create index on public.markets (parent_market_id, status);

-- Resolves an expired round: pays 1 pt/share to holders of the winning
-- outcome, same payout mechanics as resolve_market(), minus the admin
-- check and with resolved_by left null (no human resolved this).
create or replace function public.resolve_leader_round(
  p_market_id          uuid,
  p_winning_outcome_id uuid
) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_m markets%rowtype; v_paid numeric;
begin
  select * into v_m from markets where id = p_market_id for update;
  if not found then raise exception 'unknown market'; end if;
  if v_m.status not in ('open','closed') then
    raise exception 'market already settled';
  end if;
  if not exists (select 1 from outcomes where id = p_winning_outcome_id and market_id = p_market_id) then
    raise exception 'outcome does not belong to this market';
  end if;

  with winners as (
    select user_id, shares from positions
     where market_id = p_market_id and outcome_id = p_winning_outcome_id
  )
  update profiles p set balance = p.balance + w.shares
    from winners w where p.id = w.user_id;

  select coalesce(sum(shares), 0) into v_paid
    from positions where market_id = p_market_id and outcome_id = p_winning_outcome_id;

  delete from positions where market_id = p_market_id;

  update markets set status = 'resolved', resolved_outcome_id = p_winning_outcome_id,
         resolution_note = '60s TWAP auto-resolution', resolved_at = now(), resolved_by = null
   where id = p_market_id;

  insert into admin_log (actor, action, market_id, detail)
  values (null, 'resolve_leader_round', p_market_id,
          jsonb_build_object('outcome', p_winning_outcome_id, 'paid_out', v_paid));

  return jsonb_build_object('ok', true, 'paid_out', v_paid);
end $$;

revoke all on function public.resolve_leader_round(uuid, uuid) from public, anon, authenticated;
grant execute on function public.resolve_leader_round(uuid, uuid) to service_role;

-- Opens the next round for a track. p_outcome_labels order is preserved as
-- `ord` — the rollover function relies on round outcomes sitting at the
-- same ord as their parent-market counterpart to map a TWAP winner back to
-- this round's own outcome id.
create or replace function public.create_leader_round(
  p_parent_market_id uuid,
  p_question         text,
  p_slug             text,
  p_b                numeric,
  p_closes_at        timestamptz,
  p_outcome_labels   text[]
) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_market_id uuid;
begin
  if array_length(p_outcome_labels, 1) is null or array_length(p_outcome_labels, 1) < 2 then
    raise exception 'at least two outcomes are required';
  end if;

  insert into markets (slug, question, resolution_source, category, parent_market_id, b, status, closes_at)
  values (
    p_slug, p_question,
    'Auto-resolved: outcome with the highest 60-second time-weighted average price in the parent market at round close.',
    'Live Round', p_parent_market_id, p_b, 'open', p_closes_at
  )
  returning id into v_market_id;

  insert into outcomes (market_id, label, ord, q)
  select v_market_id, label, ord - 1, 0
  from unnest(p_outcome_labels) with ordinality as t(label, ord);

  insert into admin_log (actor, action, market_id, detail)
  values (null, 'create_leader_round', v_market_id,
          jsonb_build_object('parent_market_id', p_parent_market_id, 'outcomes', p_outcome_labels));

  return v_market_id;
end $$;

revoke all on function public.create_leader_round(uuid, text, text, numeric, timestamptz, text[]) from public, anon, authenticated;
grant execute on function public.create_leader_round(uuid, text, text, numeric, timestamptz, text[]) to service_role;

-- Extends the f2026 SU-exec trading restriction (0010) to also cover round
-- markets tracking su-president-2026/su-gensec-2026 — without this, an
-- f2026 account blocked from trading the real race could just trade its
-- 5-minute round instead, defeating the restriction's point. Falls back to
-- the market's own slug when parent_market_id is null (every pre-existing
-- market), so this is a pure extension, not a behavior change, for
-- anything other than round markets.
create or replace function public.block_f2026_su_exec_trades()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_slug  text;
  v_email text;
begin
  select coalesce(pm.slug, m.slug) into v_slug
  from public.markets m
  left join public.markets pm on pm.id = m.parent_market_id
  where m.id = new.market_id;

  if v_slug in ('su-president-2026', 'su-gensec-2026') then
    select email into v_email from public.profiles where id = new.user_id;
    if v_email like 'f2026%' then
      raise exception 'f2026 accounts cannot trade in SU Executive markets' using errcode = '42501';
    end if;
  end if;

  return new;
end $$;
