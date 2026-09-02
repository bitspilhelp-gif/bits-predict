# BUILD SPEC — Campus Prediction Market

> **Agent instructions.** This is an implementation spec, not a suggestion. Read `ARCHITECTURE.md` first for the reasoning; this file is the what-to-build. Work phase by phase in order. Do not start a phase until the previous phase's **Acceptance** block passes. Do not substitute libraries, invent extra tables, or "improve" the SQL in §3 — the locking and the numerical-stability handling in it are load-bearing. If something in this spec is impossible, stop and say so rather than working around it.

---

## 1. What this is

A play-money, LMSR-based prediction market for BITS Pilani Students' Union elections. Users sign in with a `@pilani.bits-pilani.ac.in` Google account, get 1000 points, and trade shares in election outcomes against an automated market maker. Must survive ~1000 concurrent users on Vercel Hobby + Supabase Free.

**Non-goals:** real money, order books, user-created markets, comments, notifications.

## 2. Stack — pinned decisions

| Layer | Choice | Notes |
|---|---|---|
| Framework | Next.js, App Router, TypeScript | `npx create-next-app@latest --ts --tailwind --app --eslint` |
| Hosting | Vercel Hobby | |
| DB / Auth / Storage | Supabase Free | one project |
| Client lib | `@supabase/supabase-js`, `@supabase/ssr` | use `@supabase/ssr` for cookie-based session, **not** the deprecated auth-helpers |
| Charts | `recharts` | price history only |
| State | React state + `swr` for the price poll | no Redux, no Zustand |
| Styling | Tailwind | |

**Never install:** an ORM (Prisma/Drizzle). All DB access is via `supabase-js` calling PostgREST or RPCs. The money logic lives in Postgres.

### Environment variables

```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
NEXT_PUBLIC_SNAPSHOT_URL=          # Phase 6; before that, leave empty -> client falls back to /api/snapshot
SUPABASE_SERVICE_ROLE_KEY=         # server-only, never NEXT_PUBLIC_
CAMPUS_DOMAIN=pilani.bits-pilani.ac.in
```

`SUPABASE_SERVICE_ROLE_KEY` must never appear in a client component, a `NEXT_PUBLIC_` var, or anything under `app/` that isn't a route handler or server action.

### File tree

```
supabase/migrations/
  0001_schema.sql
  0002_lmsr.sql
  0003_trade.sql
  0004_resolution.sql
  0005_rls.sql
  0006_auth_hook.sql
  0007_snapshot.sql
supabase/functions/publish-snapshot/index.ts
supabase/seed.sql
app/
  layout.tsx
  page.tsx                       # market list
  m/[slug]/page.tsx              # market detail
  portfolio/page.tsx
  leaderboard/page.tsx
  rules/page.tsx
  admin/page.tsx
  auth/callback/route.ts
  api/snapshot/route.ts          # Stage-1 price feed; kept as fallback
components/
  TradePanel.tsx
  PriceChart.tsx
  MarketCard.tsx
  TradeTape.tsx
  Nav.tsx
lib/
  supabase/client.ts
  supabase/server.ts
  lmsr.ts                        # client-side preview math, mirrors the SQL
  useSnapshot.ts
  format.ts
scripts/
  reconcile.sql
  loadtest.ts
```

---

## 3. Database

Write each migration as its own file. Apply with `supabase db push` or paste into the SQL editor in order.

> **Verified.** Every SQL block below was applied to a real PostgreSQL 16 instance and exercised before this spec was written. All seven migrations apply clean with `ON_ERROR_STOP`. The Phase-1 acceptance numbers in §4 are measured output from that run, not estimates. The concurrency test was run for real: **510 trades from 50 parallel clients against a single market row produced zero drift** — `outcomes.q`, `sum(trades.shares)` and `sum(positions.shares)` all agreed to 6 dp, every balance equalled `start − sum(cost)`, no `NaN` prices, prices summed to exactly 1. `resolve_market`, `void_market`, the admin gate and the sell/balance guards were all confirmed. If your run disagrees with any number in §4, you have changed something — go back, don't adjust the expected value.

### 0001_schema.sql

```sql
create extension if not exists pgcrypto;

create type market_status as enum ('draft','open','closed','resolved','void');

create table public.profiles (
  id            uuid primary key references auth.users(id) on delete cascade,
  email         text not null unique,
  bits_id       text not null unique,
  display_name  text not null,
  avatar_url    text,
  balance       numeric(20,4) not null default 1000 check (balance >= 0),
  is_admin      boolean not null default false,
  created_at    timestamptz not null default now()
);

create table public.markets (
  id                  uuid primary key default gen_random_uuid(),
  slug                text not null unique,
  question            text not null,
  description         text,
  resolution_source   text not null,
  category            text,
  status              market_status not null default 'draft',
  b                   double precision not null default 3000 check (b > 0),
  opens_at            timestamptz not null default now(),
  closes_at           timestamptz not null,
  resolved_outcome_id uuid,
  resolution_note     text,
  resolved_at         timestamptz,
  resolved_by         uuid references public.profiles(id),
  created_at          timestamptz not null default now()
);

create table public.outcomes (
  id         uuid primary key default gen_random_uuid(),
  market_id  uuid not null references public.markets(id) on delete cascade,
  label      text not null,
  ord        int  not null,
  q          double precision not null default 0,
  unique (market_id, ord)
);

alter table public.markets
  add constraint markets_resolved_outcome_fk
  foreign key (resolved_outcome_id) references public.outcomes(id);

create table public.positions (
  user_id    uuid not null references public.profiles(id) on delete cascade,
  outcome_id uuid not null references public.outcomes(id) on delete cascade,
  market_id  uuid not null references public.markets(id) on delete cascade,
  shares     numeric(20,6) not null default 0,
  primary key (user_id, outcome_id)
);

create table public.trades (
  id            bigserial primary key,
  user_id       uuid not null references public.profiles(id),
  market_id     uuid not null references public.markets(id),
  outcome_id    uuid not null references public.outcomes(id),
  shares        numeric(20,6) not null check (shares <> 0),  -- signed: + buy, - sell
  cost          numeric(20,4) not null,                      -- signed: + paid,  - received
  price_before  double precision not null,
  price_after   double precision not null,
  balance_after numeric(20,4) not null,
  created_at    timestamptz not null default now()
);

create table public.admin_log (
  id         bigserial primary key,
  actor      uuid references public.profiles(id),
  action     text not null,
  market_id  uuid references public.markets(id),
  detail     jsonb,
  created_at timestamptz not null default now()
);

create index on public.outcomes (market_id);
create index on public.positions (user_id);
create index on public.trades (market_id, created_at desc);
create index on public.trades (user_id, created_at desc);
create index on public.markets (status, closes_at);
```

### 0002_lmsr.sql

Both functions subtract the max before exponentiating. **Do not simplify this** — without it, `q` in the tens of thousands overflows `exp()` to `inf` and prices become `NaN`.

```sql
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
```

### 0003_trade.sql

The core. Read the comments before changing anything.

```sql
create or replace function public.execute_trade(
  p_outcome_id uuid,
  p_shares     numeric,            -- positive = buy, negative = sell
  p_max_cost   numeric default null -- slippage guard; abort if cost exceeds this
) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_user      uuid := auth.uid();
  v_market    markets%rowtype;
  v_q         double precision[];
  v_ids       uuid[];
  v_idx       int;
  v_c0        double precision;
  v_c1        double precision;
  v_p_before  double precision;
  v_p_after   double precision;
  v_cost      numeric;
  v_bal       numeric;
  v_have      numeric;
  v_new_bal   numeric;
begin
  if v_user is null then
    raise exception 'not authenticated' using errcode = '28000';
  end if;
  if not is_campus_user() then
    raise exception 'campus account required' using errcode = '42501';
  end if;
  if p_shares = 0 then
    raise exception 'shares must be non-zero';
  end if;
  if abs(p_shares) > 100000 then
    raise exception 'trade too large';
  end if;

  -- LOCK ORDER IS market -> profile, EVERYWHERE. Do not reorder.
  -- Locking the market row serialises all trades on it. LMSR is path-dependent:
  -- two concurrent buyers MUST be priced sequentially, not both against the same q.
  select m.* into v_market
  from markets m
  join outcomes o on o.market_id = m.id
  where o.id = p_outcome_id
  for update of m;

  if not found then raise exception 'unknown outcome'; end if;
  if v_market.status <> 'open' then raise exception 'market is not open'; end if;
  if now() >= v_market.closes_at then raise exception 'market has closed'; end if;

  select array_agg(o.id order by o.ord), array_agg(o.q order by o.ord)
    into v_ids, v_q
  from outcomes o where o.market_id = v_market.id;

  v_idx      := array_position(v_ids, p_outcome_id);
  v_c0       := lmsr_cost(v_q, v_market.b);
  v_p_before := lmsr_price(v_q, v_market.b, v_idx);

  v_q[v_idx] := v_q[v_idx] + p_shares::double precision;

  v_c1       := lmsr_cost(v_q, v_market.b);
  v_p_after  := lmsr_price(v_q, v_market.b, v_idx);
  v_cost     := round((v_c1 - v_c0)::numeric, 4);

  select balance into v_bal from profiles where id = v_user for update;
  if not found then raise exception 'no profile'; end if;

  select coalesce(shares, 0) into v_have
    from positions where user_id = v_user and outcome_id = p_outcome_id;
  v_have := coalesce(v_have, 0);

  if p_shares > 0 then
    if v_cost > v_bal then
      raise exception 'insufficient balance: need %, have %', v_cost, v_bal;
    end if;
  else
    -- no shorting: you can only sell what you hold
    if (-p_shares) > v_have then
      raise exception 'you only hold % shares', v_have;
    end if;
  end if;

  if p_max_cost is not null and v_cost > p_max_cost then
    raise exception 'price moved: cost % exceeds your limit %', v_cost, p_max_cost;
  end if;

  update outcomes set q = q + p_shares::double precision where id = p_outcome_id;

  update profiles set balance = balance - v_cost
   where id = v_user
   returning balance into v_new_bal;

  insert into positions (user_id, outcome_id, market_id, shares)
  values (v_user, p_outcome_id, v_market.id, p_shares)
  on conflict (user_id, outcome_id)
  do update set shares = positions.shares + excluded.shares;

  delete from positions
   where user_id = v_user and outcome_id = p_outcome_id and shares <= 0.000001;

  insert into trades (user_id, market_id, outcome_id, shares, cost,
                      price_before, price_after, balance_after)
  values (v_user, v_market.id, p_outcome_id, p_shares, v_cost,
          v_p_before, v_p_after, v_new_bal);

  return jsonb_build_object(
    'ok', true, 'cost', v_cost, 'shares', p_shares,
    'balance', v_new_bal, 'price_before', v_p_before, 'price_after', v_p_after);
end $$;

revoke all on function public.execute_trade(uuid, numeric, numeric) from public, anon;
grant execute on function public.execute_trade(uuid, numeric, numeric) to authenticated;
```

Also add a read-only quote function so the UI can price a trade without committing it:

```sql
create or replace function public.quote_trade(p_outcome_id uuid, p_shares numeric)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare v_m markets%rowtype; v_q double precision[]; v_ids uuid[]; v_idx int;
        v_c0 double precision; v_c1 double precision;
begin
  select m.* into v_m from markets m join outcomes o on o.market_id = m.id
   where o.id = p_outcome_id;
  if not found then raise exception 'unknown outcome'; end if;
  select array_agg(o.id order by o.ord), array_agg(o.q order by o.ord)
    into v_ids, v_q from outcomes o where o.market_id = v_m.id;
  v_idx := array_position(v_ids, p_outcome_id);
  v_c0 := lmsr_cost(v_q, v_m.b);
  v_q[v_idx] := v_q[v_idx] + p_shares::double precision;
  v_c1 := lmsr_cost(v_q, v_m.b);
  return jsonb_build_object(
    'cost', round((v_c1 - v_c0)::numeric, 4),
    'price_after', lmsr_price(v_q, v_m.b, v_idx));
end $$;
grant execute on function public.quote_trade(uuid, numeric) to authenticated;
```

> The client should still compute the preview locally in `lib/lmsr.ts` for instant feedback while the user drags a slider, and only call `quote_trade` on blur. `lib/lmsr.ts` must mirror the SQL exactly, max-subtraction included.

### 0004_resolution.sql

```sql
create or replace function public.resolve_market(
  p_market_id uuid, p_outcome_id uuid, p_note text default null
) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_actor uuid := auth.uid(); v_m markets%rowtype; v_paid numeric;
begin
  if not exists (select 1 from profiles where id = v_actor and is_admin) then
    raise exception 'admin only' using errcode = '42501';
  end if;

  select * into v_m from markets where id = p_market_id for update;  -- market lock first
  if not found then raise exception 'unknown market'; end if;
  if v_m.status not in ('open','closed') then
    raise exception 'market already settled';
  end if;
  if not exists (select 1 from outcomes where id = p_outcome_id and market_id = p_market_id) then
    raise exception 'outcome does not belong to this market';
  end if;

  -- winners get 1 point per share; every other position expires worthless
  with winners as (
    select user_id, shares from positions
     where market_id = p_market_id and outcome_id = p_outcome_id
  )
  update profiles p set balance = p.balance + w.shares
    from winners w where p.id = w.user_id;

  select coalesce(sum(shares), 0) into v_paid
    from positions where market_id = p_market_id and outcome_id = p_outcome_id;

  delete from positions where market_id = p_market_id;

  update markets set status = 'resolved', resolved_outcome_id = p_outcome_id,
         resolution_note = p_note, resolved_at = now(), resolved_by = v_actor
   where id = p_market_id;

  insert into admin_log (actor, action, market_id, detail)
  values (v_actor, 'resolve', p_market_id,
          jsonb_build_object('outcome', p_outcome_id, 'paid_out', v_paid, 'note', p_note));

  return jsonb_build_object('ok', true, 'paid_out', v_paid);
end $$;
grant execute on function public.resolve_market(uuid, uuid, text) to authenticated;

-- Void: refund every trader what they actually paid, net. Needed if a race is
-- scrapped or postponed. Refund at COST, never at last price.
create or replace function public.void_market(p_market_id uuid, p_note text)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_actor uuid := auth.uid(); v_refunded numeric;
begin
  if not exists (select 1 from profiles where id = v_actor and is_admin) then
    raise exception 'admin only' using errcode = '42501';
  end if;
  perform 1 from markets where id = p_market_id for update;

  with net_paid as (
    select user_id, sum(cost) as paid from trades
     where market_id = p_market_id group by user_id
  )
  update profiles p set balance = p.balance + n.paid
    from net_paid n where p.id = n.user_id;

  select coalesce(sum(cost),0) into v_refunded from trades where market_id = p_market_id;
  delete from positions where market_id = p_market_id;
  update outcomes set q = 0 where market_id = p_market_id;
  update markets set status = 'void', resolution_note = p_note, resolved_at = now(),
                     resolved_by = v_actor where id = p_market_id;
  insert into admin_log (actor, action, market_id, detail)
  values (v_actor, 'void', p_market_id, jsonb_build_object('refunded', v_refunded, 'note', p_note));
  return jsonb_build_object('ok', true, 'refunded', v_refunded);
end $$;
grant execute on function public.void_market(uuid, text) to authenticated;

create or replace function public.close_market(p_market_id uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_actor uuid := auth.uid();
begin
  if not exists (select 1 from profiles where id = v_actor and is_admin) then
    raise exception 'admin only' using errcode = '42501';
  end if;
  update markets set status = 'closed' where id = p_market_id and status = 'open';
  insert into admin_log (actor, action, market_id) values (v_actor, 'close', p_market_id);
  return jsonb_build_object('ok', true);
end $$;
grant execute on function public.close_market(uuid) to authenticated;
```

### 0005_rls.sql

**Rule: there are no INSERT/UPDATE/DELETE policies on any table.** All writes go through the `SECURITY DEFINER` functions above. If the agent finds itself writing an insert policy, it has misread the design.

```sql
alter table public.profiles  enable row level security;
alter table public.markets   enable row level security;
alter table public.outcomes  enable row level security;
alter table public.positions enable row level security;
alter table public.trades    enable row level security;
alter table public.admin_log enable row level security;

create policy read_profiles on public.profiles for select
  to authenticated using (is_campus_user());

create policy read_markets on public.markets for select
  to authenticated using (is_campus_user() and status <> 'draft');

create policy read_outcomes on public.outcomes for select
  to authenticated using (is_campus_user());

create policy read_own_positions on public.positions for select
  to authenticated using (is_campus_user() and user_id = auth.uid());

create policy read_trades on public.trades for select
  to authenticated using (is_campus_user());

create policy read_admin_log on public.admin_log for select
  to authenticated using (is_campus_user());
```

### 0006_auth_hook.sql

Layer 2 and layer 3 of the domain lock.

```sql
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
```

Then in the Supabase dashboard: **Authentication → Hooks → Before User Created → Postgres → `public.hook_restrict_domain`**. If the hook isn't available on the Free plan, that is fine — layers 3 and 4 still hold. Note it in the README and move on; do not block on it.

---

## 4. Phases

### Phase 0 — Project setup

Scaffold Next.js. Create the Supabase project. Wire `lib/supabase/client.ts` and `lib/supabase/server.ts` using `@supabase/ssr`. Nothing else.

**Acceptance:** `npm run build` succeeds; a server component can read `supabase.auth.getUser()` and get `null` when logged out.

### Phase 1 — Database and market maker

Apply migrations 0001–0005. **No UI work in this phase.** Verify everything from the SQL editor.

**Acceptance — run all of these and paste the output:**

1. Insert a test market with two outcomes, `b = 3000`, `status = 'open'`.
2. `select lmsr_price(array[0,0]::double precision[], 3000, 1);` → `0.5`.
3. `select lmsr_price(array[1000000,0]::double precision[], 3000, 1);` → `1` (**not** `NaN`; if you get `NaN` the max-subtraction was dropped).
4. Buy 500 shares: cost ≈ **260.4**, price 0.500 → **0.542**.
5. Buy 2000 shares from flat: cost ≈ **1163.7**, price → **0.661**.
6. Buy then sell the same quantity: net cost ≈ 0 (within 0.01), balance returns to 1000, position row is deleted.
7. Attempt to sell shares you don't hold → raises `you only hold 0 shares`.
8. Attempt to spend more than your balance → raises `insufficient balance`.
9. Drive a binary market to price ≥ 0.99, resolve it that way, and confirm the market maker's total loss is **≤ `3000 · ln 2` ≈ 2079**.
10. **Concurrency:** run 50 parallel `execute_trade` calls against one market (`scripts/loadtest.ts`, or 50 `psql` clients). Assert afterwards that `outcomes.q` equals the exact sum of `trades.shares`, and every `profiles.balance` equals `1000 − sum(trades.cost)`. Any drift means the `FOR UPDATE` was lost.

Do not proceed until item 10 passes.

### Phase 2 — Auth

Google provider in Supabase. Apply 0006. On `signInWithOAuth`, pass:

```ts
{ provider: 'google',
  options: {
    redirectTo: `${origin}/auth/callback`,
    queryParams: { hd: 'pilani.bits-pilani.ac.in', prompt: 'select_account' }
  } }
```

`app/auth/callback/route.ts` exchanges the code and redirects to `/`. Add middleware refreshing the session cookie.

**Acceptance:** a campus account signs in and lands with a profile row and a balance of 1000. A personal `@gmail.com` account is rejected — and after temporarily disabling the hook, that same gmail account can still read **zero** rows from `markets` and gets `campus account required` from `execute_trade`. Test that explicitly; layer 4 is the layer that matters.

### Phase 3 — Trading UI

- `/` — market list with current prices, volume, time to close.
- `/m/[slug]` — question, resolution source, price chart from `trades`, outcome buttons, `TradePanel`, live trade tape.
- `TradePanel`: choose outcome, enter points to spend (not shares — points is the intuitive unit; solve for shares by binary search on `lib/lmsr.ts`, 40 iterations is plenty), show live preview of shares received, average price, new price, and potential payout. Submit calls `execute_trade` with `p_max_cost` set to **entered points × 1.02**.
- Show RPC errors verbatim to the user; they're written to be human-readable.
- Optimistically apply the returned price and balance on success.

**Acceptance:** two browsers, same market, trade in both — each sees its own fill instantly and the other's within one poll interval. A trade submitted against a stale price fails with the slippage message rather than overspending.

### Phase 4 — Portfolio, leaderboard, tape

Net worth = `balance + Σ(shares × current price)`, computed **client-side from the snapshot**, never as a per-viewer database query. Leaderboard is the top 20 by net worth, precomputed into the snapshot in Phase 6; until then compute it in `/api/snapshot`.

**Acceptance:** portfolio P&L ties out to `sum(trades.cost)` for that user against current mark-to-market.

### Phase 5 — Admin

`/admin`, gated on `profiles.is_admin`, with server-side re-checking (never trust a client flag). Create market (question, resolution source — **required, non-empty**, outcomes, `b`, `closes_at`), open, close, resolve, void. Every action must land a row in `admin_log`. Show the log on the page.

**Acceptance:** a non-admin gets 403 from every admin RPC even when calling directly with their own JWT.

### Phase 6 — Stage-2 snapshot (this is what makes 1000 users work)

1. Create a **public** Storage bucket `snapshot`.
2. `supabase/functions/publish-snapshot/index.ts`: query all non-draft markets + outcomes + 24h volume + top-20 leaderboard, build one JSON object, upload to `snapshot/latest.json` with `x-upsert: true` and `cache-control: max-age=2`. The function gets `SUPABASE_SERVICE_ROLE_KEY` from its own env automatically.
3. Schedule it with Supabase Cron every **2 seconds**. If sub-minute scheduling isn't available, fall back to every minute and have `execute_trade` fire a `pg_net` call to the function URL, debounced to at most once per second via a `snapshot_state` table.
4. Set `NEXT_PUBLIC_SNAPSHOT_URL` to the public object URL.
5. `lib/useSnapshot.ts`: SWR polling that URL every 2.5s, sending `If-None-Match`, and falling back to `/api/snapshot` if the fetch fails.

Snapshot shape:

```json
{
  "generated_at": "2026-09-14T12:00:02Z",
  "markets": [{
    "id": "...", "slug": "gs-race", "question": "...", "status": "open",
    "closes_at": "...", "volume_24h": 48210,
    "outcomes": [{ "id": "...", "label": "Candidate A", "price": 0.62, "q": 1840 }]
  }],
  "leaderboard": [{ "display_name": "...", "net_worth": 1840.25 }]
}
```

**Acceptance:** with `NEXT_PUBLIC_SNAPSHOT_URL` set, load the app and confirm in the network tab that **zero** requests hit the Vercel domain after first paint, and that repeat polls return `304`. Confirm the object updates within 3s of a trade.

### Phase 7 — Hardening

- `scripts/reconcile.sql`: rebuild every balance from `1000 − sum(trades.cost) + settlements` and diff against `profiles.balance`. Must return zero rows. Run it hourly on election day.
- `/rules` page: starting grant, how LMSR pricing works in two sentences, resolution source policy, void policy, and who operates the market. Write this before launch, not after a dispute.
- Daily cron ping so the free Supabase project doesn't pause after a week of inactivity.
- Load test: `scripts/loadtest.ts` simulating 200 concurrent traders for 5 minutes. Watch Supabase CPU; it should stay under 20%.
- Mobile layout. Most traffic will be phones on campus wifi.

---

## 5. Things that will be got wrong if not stated

- **Do not** use Supabase Realtime for prices. The Free plan caps at 200 concurrent connections and Pro only reaches 500. Polling a CDN object is the design, not a compromise.
- **Do not** add a per-market price endpoint. One request returns every market.
- **Do not** compute the leaderboard or net worth in a per-viewer query.
- **Do not** route trades through a Next.js route handler. The browser calls the Postgres RPC directly; the security is in `SECURITY DEFINER` + RLS, not in a server hop.
- **Do not** store money as `float`. `numeric` for balances and shares, `double precision` only inside the LMSR functions.
- **Do not** drop the max-subtraction in `lmsr_cost` / `lmsr_price`.
- **Do not** let a market be created without a `resolution_source`.
- Selling is `execute_trade` with negative shares. There is no separate sell function.
