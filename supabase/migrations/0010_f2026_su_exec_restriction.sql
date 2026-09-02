-- Election-integrity restriction: f2026 (incoming first-year) accounts may
-- not trade in the two headline SU Executive races.
--
-- Implemented as a BEFORE INSERT trigger on `trades`, not by editing
-- execute_trade() in 0003_trade.sql — same reason 0007_snapshot.sql gives
-- for doing the same thing: that function is the verified, load-bearing
-- one. Raising here aborts execute_trade's whole transaction, so the
-- outcomes.q/balance/position updates it already made roll back too — the
-- same "let it fail and roll back" pattern as the `balance >= 0` check
-- (ARCHITECTURE.md §5). quote_trade() is deliberately untouched: it never
-- inserts into `trades`, so previews still work for everyone — only the
-- actual trade is blocked.
create or replace function public.block_f2026_su_exec_trades()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_slug  text;
  v_email text;
begin
  select slug into v_slug from public.markets where id = new.market_id;

  if v_slug in ('su-president-2026', 'su-gensec-2026') then
    select email into v_email from public.profiles where id = new.user_id;
    if v_email like 'f2026%' then
      raise exception 'f2026 accounts cannot trade in SU Executive markets' using errcode = '42501';
    end if;
  end if;

  return new;
end $$;

create trigger trg_block_f2026_su_exec_trades
  before insert on public.trades
  for each row execute function public.block_f2026_su_exec_trades();
