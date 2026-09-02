-- The core. Read the comments before changing anything.

create or replace function public.execute_trade(
  p_outcome_id uuid,
  p_shares     numeric,            -- positive = buy, negative = sell
  p_max_cost   numeric default null -- slippage guard; abort if cost exceeds this
) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_user      uuid := auth.uid();
  v_market    markets%rowtype;
  v_q         double precision[];
  v_ids       uuid[];
  v_idx       int;
  v_c0        double precision;
  v_c1        double precision;
  v_p_before  double precision;
  v_p_after   double precision;
  v_cost      numeric;
  v_bal       numeric;
  v_have      numeric;
  v_new_bal   numeric;
begin
  if v_user is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;
  if not is_campus_user() then
    raise exception 'campus account required' using errcode = '42501';
  end if;
  if p_shares = 0 then
    raise exception 'shares must be non-zero';
  end if;
  if abs(p_shares) > 100000 then
    raise exception 'trade too large';
  end if;

  -- LOCK ORDER IS market -> profile, EVERYWHERE. Do not reorder.
  -- Locking the market row serialises all trades on it. LMSR is path-dependent:
  -- two concurrent buyers MUST be priced sequentially, not both against the same q.
  select m.* into v_market
  from markets m
  join outcomes o on o.market_id = m.id
  where o.id = p_outcome_id
  for update of m;

  if not found then raise exception 'unknown outcome'; end if;
  if v_market.status <> 'open' then raise exception 'market is not open'; end if;
  if now() >= v_market.closes_at then raise exception 'market has closed'; end if;

  select array_agg(o.id order by o.ord), array_agg(o.q order by o.ord)
    into v_ids, v_q
  from outcomes o where o.market_id = v_market.id;

  v_idx      := array_position(v_ids, p_outcome_id);
  v_c0       := lmsr_cost(v_q, v_market.b);
  v_p_before := lmsr_price(v_q, v_market.b, v_idx);

  v_q[v_idx] := v_q[v_idx] + p_shares::double precision;

  v_c1       := lmsr_cost(v_q, v_market.b);
  v_p_after  := lmsr_price(v_q, v_market.b, v_idx);
  v_cost     := round((v_c1 - v_c0)::numeric, 4);

  select balance into v_bal from profiles where id = v_user for update;
  if not found then raise exception 'no profile'; end if;

  select coalesce(shares, 0) into v_have
    from positions where user_id = v_user and outcome_id = p_outcome_id;
  v_have := coalesce(v_have, 0);

  if p_shares > 0 then
    if v_cost > v_bal then
      raise exception 'insufficient balance: need %, have %', v_cost, v_bal;
    end if;
  else
    -- no shorting: you can only sell what you hold
    if (-p_shares) > v_have then
      raise exception 'you only hold % shares', v_have;
    end if;
  end if;

  if p_max_cost is not null and v_cost > p_max_cost then
    raise exception 'price moved: cost % exceeds your limit %', v_cost, p_max_cost;
  end if;

  update outcomes set q = q + p_shares::double precision where id = p_outcome_id;

  update profiles set balance = balance - v_cost
   where id = v_user
   returning balance into v_new_bal;

  insert into positions (user_id, outcome_id, market_id, shares)
  values (v_user, p_outcome_id, v_market.id, p_shares)
  on conflict (user_id, outcome_id)
  do update set shares = positions.shares + excluded.shares;

  delete from positions
   where user_id = v_user and outcome_id = p_outcome_id and shares <= 0.000001;

  insert into trades (user_id, market_id, outcome_id, shares, cost,
                      price_before, price_after, balance_after)
  values (v_user, v_market.id, p_outcome_id, p_shares, v_cost,
          v_p_before, v_p_after, v_new_bal);

  return jsonb_build_object(
    'ok', true, 'cost', v_cost, 'shares', p_shares,
    'balance', v_new_bal, 'price_before', v_p_before, 'price_after', v_p_after);
end $$;

revoke all on function public.execute_trade(uuid, numeric, numeric) from public, anon;
grant execute on function public.execute_trade(uuid, numeric, numeric) to authenticated;

-- Read-only quote function so the UI can price a trade without committing it.
create or replace function public.quote_trade(p_outcome_id uuid, p_shares numeric)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare v_m markets%rowtype; v_q double precision[]; v_ids uuid[]; v_idx int;
        v_c0 double precision; v_c1 double precision;
begin
  select m.* into v_m from markets m join outcomes o on o.market_id = m.id
   where o.id = p_outcome_id;
  if not found then raise exception 'unknown outcome'; end if;
  select array_agg(o.id order by o.ord), array_agg(o.q order by o.ord)
    into v_ids, v_q from outcomes o where o.market_id = v_m.id;
  v_idx := array_position(v_ids, p_outcome_id);
  v_c0 := lmsr_cost(v_q, v_m.b);
  v_q[v_idx] := v_q[v_idx] + p_shares::double precision;
  v_c1 := lmsr_cost(v_q, v_m.b);
  return jsonb_build_object(
    'cost', round((v_c1 - v_c0)::numeric, 4),
    'price_after', lmsr_price(v_q, v_m.b, v_idx));
end $$;
grant execute on function public.quote_trade(uuid, numeric) to authenticated;
