-- Layer 2 and layer 3 of the domain lock (see ARCHITECTURE.md §6).

create or replace function public.hook_restrict_domain(event jsonb)
returns jsonb language plpgsql as $$
declare v_email text := event -> 'user' ->> 'email';
begin
  if v_email is null or split_part(v_email, '@', 2) <> 'pilani.bits-pilani.ac.in' then
    return jsonb_build_object('error', jsonb_build_object(
      'http_code', 403,
      'message', 'Sign in with your @pilani.bits-pilani.ac.in Google account.'));
  end if;
  return '{}'::jsonb;
end $$;

grant execute on function public.hook_restrict_domain(jsonb) to supabase_auth_admin;
revoke execute on function public.hook_restrict_domain(jsonb) from authenticated, anon, public;

-- Layer 3: profile creation trigger. Also mints the 1000-point starting grant.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare v_domain text := split_part(new.email, '@', 2);
begin
  if v_domain <> 'pilani.bits-pilani.ac.in' then
    raise exception 'campus accounts only';
  end if;
  insert into public.profiles (id, email, bits_id, display_name, avatar_url, balance)
  values (new.id, new.email, split_part(new.email, '@', 1),
          coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1)),
          new.raw_user_meta_data ->> 'avatar_url', 1000)
  on conflict (id) do nothing;
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Then, in the Supabase dashboard: Authentication -> Hooks -> Before User
-- Created -> Postgres -> public.hook_restrict_domain. If the hook isn't
-- available on the Free plan, that's fine — layers 3 and 4 still hold.
