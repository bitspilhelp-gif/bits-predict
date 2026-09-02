-- Both functions subtract the max before exponentiating. Do not simplify
-- this — without it, q in the tens of thousands overflows exp() to inf and
-- prices become NaN.

create or replace function public.lmsr_cost(q double precision[], b double precision)
returns double precision language plpgsql immutable as $$
declare m double precision; s double precision := 0; x double precision;
begin
  select max(v) / b into m from unnest(q) v;
  foreach x in array q loop
    s := s + exp(x / b - m);
  end loop;
  return b * (m + ln(s));
end $$;

create or replace function public.lmsr_price(q double precision[], b double precision, idx int)
returns double precision language plpgsql immutable as $$
declare m double precision; s double precision := 0; x double precision;
begin
  select max(v) / b into m from unnest(q) v;
  foreach x in array q loop
    s := s + exp(x / b - m);
  end loop;
  return exp(q[idx] / b - m) / s;
end $$;

-- domain gate used by every policy and every RPC
create or replace function public.is_campus_user()
returns boolean language sql stable as $$
  select coalesce(
    (auth.jwt() ->> 'email') like '%@pilani.bits-pilani.ac.in'
    and coalesce((auth.jwt() -> 'user_metadata' ->> 'email_verified')::boolean, false),
    false);
$$;
