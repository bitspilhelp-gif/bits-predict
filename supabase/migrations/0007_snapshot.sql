-- Stage-2 snapshot debounce (BUILD_SPEC.md §4 Phase 6, step 3). This is the
-- FALLBACK path: try native sub-minute Supabase Cron on the
-- publish-snapshot Edge Function first (Dashboard -> Edge Functions ->
-- Cron, every 2s). If that isn't available on your plan, this trigger
-- fires a debounced pg_net call after every trade instead, capped at once
-- per second so a burst of concurrent trades doesn't spam the function.
--
-- Deliberately implemented as an AFTER INSERT trigger on `trades` rather
-- than by editing execute_trade() in 0003_trade.sql — that function is the
-- verified, load-bearing one; this achieves "execute_trade fires a pg_net
-- call" without touching it.
--
-- pg_net is a Supabase-only extension (not in vanilla Postgres), so this
-- migration can only be verified against a real Supabase project, not the
-- local Postgres used to verify 0001-0005.

create extension if not exists pg_net;

create table public.snapshot_state (
  id              boolean primary key default true check (id), -- singleton row
  last_invoked    timestamptz not null default 'epoch',
  function_url    text default 'https://ohiwcprzbrqcyumvovqj.supabase.co/functions/v1/publish-snapshot',
  function_secret text default ''
);
insert into public.snapshot_state (id, function_url, function_secret)
values (true, 'https://ohiwcprzbrqcyumvovqj.supabase.co/functions/v1/publish-snapshot', '')
on conflict (id) do nothing;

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
