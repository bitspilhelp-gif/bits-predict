-- 0019_exclude_leaderboard_emails.sql
-- Allows excluding specific accounts/emails from the public leaderboard.

alter table public.profiles
  add column if not exists excluded_from_leaderboard boolean not null default false;

-- RPC function to exclude an array of emails from the leaderboard
create or replace function public.exclude_emails_from_leaderboard(p_emails text[])
returns table(updated_count int, updated_emails text[]) language plpgsql security definer set search_path = public as $$
declare
  v_count int;
  v_list text[];
begin
  update public.profiles
  set excluded_from_leaderboard = true
  where lower(email) = any(
    select lower(trim(e)) from unnest(p_emails) as e where trim(e) <> ''
  )
  returning email into v_list;

  v_count := coalesce(array_length(v_list, 1), 0);
  return query select v_count, coalesce(v_list, array[]::text[]);
end $$;

-- RPC function to restore an array of emails to the leaderboard
create or replace function public.include_emails_in_leaderboard(p_emails text[])
returns table(updated_count int, updated_emails text[]) language plpgsql security definer set search_path = public as $$
declare
  v_count int;
  v_list text[];
begin
  update public.profiles
  set excluded_from_leaderboard = false
  where lower(email) = any(
    select lower(trim(e)) from unnest(p_emails) as e where trim(e) <> ''
  )
  returning email into v_list;

  v_count := coalesce(array_length(v_list, 1), 0);
  return query select v_count, coalesce(v_list, array[]::text[]);
end $$;

grant execute on function public.exclude_emails_from_leaderboard(text[]) to authenticated, service_role;
grant execute on function public.include_emails_in_leaderboard(text[]) to authenticated, service_role;
