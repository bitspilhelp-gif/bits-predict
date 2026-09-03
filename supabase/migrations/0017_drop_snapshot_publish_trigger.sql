-- 0017_drop_snapshot_publish_trigger.sql
-- Supabase Cron runs publish-snapshot on its own 2s schedule (confirmed
-- active). The debounced pg_net trigger 0007_snapshot.sql added as a
-- *fallback* is now redundant overhead: every trade insert pays for a
-- `for update` row lock on the snapshot_state singleton, and up to once a
-- second, fires an async net.http_post to re-invoke the same expensive
-- full-scan function Cron already calls independently.
--
-- snapshot_state is deliberately left in place — re-enabling this fallback
-- later is a single `create trigger` statement, not a second migration.
drop trigger if exists trg_publish_snapshot on public.trades;
drop function if exists public.maybe_publish_snapshot();
