-- 0018_restore_snapshot_publish_trigger.sql
-- Reverts 0017_drop_snapshot_publish_trigger.sql. That migration dropped
-- this trigger on the premise that Supabase Cron was reliably invoking
-- publish-snapshot on its own ~2s schedule, making the trigger redundant.
-- In production, Cron did not fire reliably — the snapshot Storage object
-- froze at a fixed point in time (confirmed 2026-09-04: a market created
-- and several trades executed after that point never appeared, while
-- manually invoking publish-snapshot's HTTP endpoint directly worked
-- immediately and produced correct output) — so the site was serving a
-- permanently stale snapshot with no live-updating mechanism at all.
--
-- Recreates exactly the function + trigger 0007_snapshot.sql originally
-- defined. snapshot_state (the singleton row backing the debounce) was
-- deliberately left in place by 0017 for this reason and needs no changes.
create or replace function public.maybe_publish_snapshot()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_last timestamptz;
  v_url  text;
  v_secret text;
begin
  select last_invoked, function_url, function_secret
    into v_last, v_url, v_secret
    from snapshot_state
   where id = true
     for update;

  if v_url is null or v_url = '' then
    return new; -- not configured yet — no-op rather than error on every trade
  end if;

  if now() - v_last < interval '1 second' then
    return new; -- debounced: something already triggered a refresh recently
  end if;

  update snapshot_state set last_invoked = now() where id = true;

  perform net.http_post(
    url := v_url,
    headers := jsonb_build_object(
      'Authorization', case when v_secret is not null and v_secret <> '' then 'Bearer ' || v_secret else '' end,
      'Content-Type', 'application/json'
    ),
    body := '{}'::jsonb
  );

  return new;
end $$;

create trigger trg_publish_snapshot
  after insert on public.trades
  for each row execute function public.maybe_publish_snapshot();
