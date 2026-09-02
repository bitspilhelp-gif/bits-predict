-- Rule: there are no INSERT/UPDATE/DELETE policies on any table. All writes
-- go through the SECURITY DEFINER functions above. If you find yourself
-- writing an insert policy, you've misread the design.

alter table public.profiles  enable row level security;
alter table public.markets   enable row level security;
alter table public.outcomes  enable row level security;
alter table public.positions enable row level security;
alter table public.trades    enable row level security;
alter table public.admin_log enable row level security;

create policy read_own_profile on public.profiles for select
  to authenticated using (is_campus_user() and id = auth.uid());

create policy read_markets on public.markets for select
  to authenticated using (is_campus_user() and status <> 'draft');

create policy read_outcomes on public.outcomes for select
  to authenticated using (is_campus_user());

create policy read_own_positions on public.positions for select
  to authenticated using (is_campus_user() and user_id = auth.uid());

create policy read_trades on public.trades for select
  to authenticated using (is_campus_user());

create policy read_admin_log on public.admin_log for select
  to authenticated using (
    is_campus_user() and exists (
      select 1 from public.profiles where id = auth.uid() and is_admin = true
    )
  );
