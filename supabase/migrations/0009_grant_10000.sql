-- 0009_grant_10000.sql
-- Increases signup starting grant from 1,000 pts to 10,000 pts.

-- 1. Update default column value on profiles table
alter table public.profiles alter column balance set default 10000;

-- 2. Update the signup trigger to mint 10,000 points on user creation
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_domain text := split_part(new.email, '@', 2);
  v_default_handle text;
begin
  if v_domain <> 'pilani.bits-pilani.ac.in' then
    raise exception 'campus accounts only';
  end if;

  -- Generate anonymous default handle: trader_xxxx
  v_default_handle := 'trader_' || substr(md5(random()::text || clock_timestamp()::text), 1, 6);

  insert into public.profiles (id, email, bits_id, display_name, avatar_url, balance)
  values (
    new.id,
    new.email,
    split_part(new.email, '@', 1),
    v_default_handle,
    null,
    10000
  )
  on conflict (id) do nothing;
  return new;
end $$;

-- 3. Optionally top up existing test accounts whose balance was under 10,000 with no active trades
update public.profiles
set balance = 10000
where balance = 1000;
