-- 0012_announcements.sql
-- Single editable announcement banner, shown on /announcements and edited
-- from /admin.

-- Singleton row: `id` is pinned to 1 via the check constraint, so there is
-- always exactly one row to update and never a second to accidentally
-- insert.
create table public.announcements (
  id         int primary key default 1 check (id = 1),
  body       text not null default '',
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles(id)
);

insert into public.announcements (id, body) values (1, '');

alter table public.announcements enable row level security;

-- Same "no insert/update/delete policies" convention as 0005_rls.sql —
-- writes only ever happen via the service-role client from
-- app/admin/actions.ts, which re-checks is_admin server-side before
-- writing (same pattern createMarket() already uses).
create policy read_announcement on public.announcements for select
  to authenticated using (is_campus_user());
