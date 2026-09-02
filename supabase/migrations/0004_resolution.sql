create or replace function public.resolve_market(
  p_market_id uuid, p_outcome_id uuid, p_note text default null
) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_actor uuid := auth.uid(); v_m markets%rowtype; v_paid numeric;
begin
  if not exists (select 1 from profiles where id = v_actor and is_admin) then
    raise exception 'admin only' using errcode = '42501';
  end if;

  select * into v_m from markets where id = p_market_id for update;  -- market lock first
  if not found then raise exception 'unknown market'; end if;
  if v_m.status not in ('open','closed') then
    raise exception 'market already settled';
  end if;
  if not exists (select 1 from outcomes where id = p_outcome_id and market_id = p_market_id) then
    raise exception 'outcome does not belong to this market';
  end if;

  -- winners get 1 point per share; every other position expires worthless
  with winners as (
    select user_id, shares from positions
     where market_id = p_market_id and outcome_id = p_outcome_id
  )
  update profiles p set balance = p.balance + w.shares
    from winners w where p.id = w.user_id;

  select coalesce(sum(shares), 0) into v_paid
    from positions where market_id = p_market_id and outcome_id = p_outcome_id;

  delete from positions where market_id = p_market_id;

  update markets set status = 'resolved', resolved_outcome_id = p_outcome_id,
         resolution_note = p_note, resolved_at = now(), resolved_by = v_actor
   where id = p_market_id;

  insert into admin_log (actor, action, market_id, detail)
  values (v_actor, 'resolve', p_market_id,
          jsonb_build_object('outcome', p_outcome_id, 'paid_out', v_paid, 'note', p_note));

  return jsonb_build_object('ok', true, 'paid_out', v_paid);
end $$;
grant execute on function public.resolve_market(uuid, uuid, text) to authenticated;

-- Void: refund every trader what they actually paid, net. Needed if a race is
-- scrapped or postponed. Refund at COST, never at last price.
create or replace function public.void_market(p_market_id uuid, p_note text)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_actor uuid := auth.uid(); v_refunded numeric;
begin
  if not exists (select 1 from profiles where id = v_actor and is_admin) then
    raise exception 'admin only' using errcode = '42501';
  end if;
  perform 1 from markets where id = p_market_id for update;

  with net_paid as (
    select user_id, sum(cost) as paid from trades
     where market_id = p_market_id group by user_id
  )
  update profiles p set balance = p.balance + n.paid
    from net_paid n where p.id = n.user_id;

  select coalesce(sum(cost),0) into v_refunded from trades where market_id = p_market_id;
  delete from positions where market_id = p_market_id;
  update outcomes set q = 0 where market_id = p_market_id;
  update markets set status = 'void', resolution_note = p_note, resolved_at = now(),
                     resolved_by = v_actor where id = p_market_id;
  insert into admin_log (actor, action, market_id, detail)
  values (v_actor, 'void', p_market_id, jsonb_build_object('refunded', v_refunded, 'note', p_note));
  return jsonb_build_object('ok', true, 'refunded', v_refunded);
end $$;
grant execute on function public.void_market(uuid, text) to authenticated;

create or replace function public.close_market(p_market_id uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_actor uuid := auth.uid();
begin
  if not exists (select 1 from profiles where id = v_actor and is_admin) then
    raise exception 'admin only' using errcode = '42501';
  end if;
  update markets set status = 'closed' where id = p_market_id and status = 'open';
  insert into admin_log (actor, action, market_id) values (v_actor, 'close', p_market_id);
  return jsonb_build_object('ok', true);
end $$;
grant execute on function public.close_market(uuid) to authenticated;
