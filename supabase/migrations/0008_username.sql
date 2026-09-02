-- 0008_username.sql
-- Enforces privacy: generated anonymous handles on signup + safe update_username RPC.

-- 1. Update the signup trigger to use random anonymous handles instead of Google full_name or email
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
    null, -- no avatar from google to prevent leaking profile image
    1000
  )
  on conflict (id) do nothing;
  return new;
end $$;

-- 2. Secure RPC for users to update their username
create or replace function public.update_username(p_username text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_user_id uuid := auth.uid();
  v_clean text := trim(p_username);
begin
  if not is_campus_user() or v_user_id is null then
    return jsonb_build_object('ok', false, 'error', 'Not authenticated.');
  end if;

  -- Validation: 3 to 20 chars, alphanumeric + underscores only
  if v_clean !~ '^[a-zA-Z0-9_]{3,20}$' then
    return jsonb_build_object('ok', false, 'error', 'Username must be 3-20 characters long and contain only letters, numbers, and underscores.');
  end if;

  -- Case-insensitive uniqueness check
  if exists (
    select 1 from public.profiles
    where lower(display_name) = lower(v_clean) and id <> v_user_id
  ) then
    return jsonb_build_object('ok', false, 'error', 'Username is already taken.');
  end if;

  update public.profiles
  set display_name = v_clean
  where id = v_user_id;

  return jsonb_build_object('ok', true, 'username', v_clean);
end $$;

grant execute on function public.update_username(text) to authenticated;
