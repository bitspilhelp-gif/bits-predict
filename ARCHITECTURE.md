# Campus Prediction Market — Architecture

**Target:** a Kalshi-style, play-money prediction market for BITS Pilani Students' Union elections.
**Constraints:** ~1000 concurrent users at peak, ₹0 hosting, Vercel + free tiers only, Google sign-in locked to `@pilani.bits-pilani.ac.in`.
**Mechanism:** LMSR automated market maker.

---

## 0. Read this first: the conflict-of-interest problem

You are contesting for General Secretary. Running the prediction market on your own election is not a technical problem, it's the biggest risk in this document.

- **Visible odds are a campaign tool.** "I'm trading at 72%" is a bandwagon argument. An Election Commission can reasonably read an unapproved website that publishes odds on candidates as unauthorised campaigning or unapproved digital media, which in most SU codes is a disqualification-grade offence.
- **You would control resolution.** Even if you never touch it, you'd be the person who can settle the market on your own race. That's indefensible if challenged.
- **Named students get a number attached to them.** The candidate sitting at 8% will not enjoy it, and neither will their proposers.

Pick one of these before writing a line of code:

1. **Ship it after voting closes**, as a permanent piece of campus infrastructure for the *next* cycle. Cleanest, zero risk, and you still get the project.
2. **Get written EC clearance first**, and hand operation to a neutral party — a club, or a committee of non-candidates. You do not hold admin. Your own race is either excluded or you publicly recuse.
3. **Run it on non-candidate questions only** for v1: turnout percentage, whether the result is announced before a given time, number of contested posts, hostel-wise voting share. All the market-design fun, none of the exposure.

Everything below is independent of which you choose.

---

## 1. The one number that shapes the whole design

Vercel's Hobby plan includes **1,000,000 edge requests per month**, and *every* request that touches Vercel's network counts, cache hits included.

A price ticker at 1000 concurrent users:

| Poll interval | Requests in a 2-hour peak window |
|---|---|
| 2s | **3.60M** |
| 4s | **1.80M** |
| 10s | 0.72M |
| 15s | 0.48M |

At any refresh rate that *feels* like a live market, one election evening burns more than your entire monthly Vercel allowance. The naive design — Next.js route handler returning prices, clients polling it — cannot work on the free tier. Not "would be slow": would hard-stop.

Supabase Realtime doesn't rescue you either: the Free plan caps at **200 concurrent peak connections**, and even the $25 Pro plan only lifts that to 500. There is no socket-per-user design that reaches 1000 users cheaply.

**So the architecture is built around one idea: the hot read path must not touch Vercel functions or Postgres at all.**

---

## 2. Three lanes

Traffic is split into three lanes with completely different cost profiles.

```
                    ┌─────────────────────────────────────────┐
   Lane A           │  Vercel CDN                             │
   page shell  ───► │  static/prerendered Next.js, JS, fonts  │  ~200k edge req total
                    └─────────────────────────────────────────┘

                    ┌─────────────────────────────────────────┐
   Lane B           │  Supabase Storage (CDN, public bucket)  │
   price feed  ───► │  latest.json — every price, every 2s    │  1.8M reads ≈ 1.6 GB
                    └─────────────────────────────────────────┘  (0.45 GB with ETags)
                                    ▲
                                    │ rewritten every 2s by Supabase Cron
                    ┌─────────────────────────────────────────┐
   Lane C           │  Supabase Postgres                      │
   trades      ───► │  execute_trade() RPC, called directly   │  ~6k writes total
                    │  from the browser with the user's JWT   │  ~7/s peak, ~3% of a core
                    └─────────────────────────────────────────┘
```

**Lane A — the app shell.** Static and prerendered. Roughly 200k edge requests for 1000 users across a whole evening of navigation, comfortably inside the 1M allowance.

**Lane B — the price feed.** One JSON object holds *every* market's prices, volumes, and the top-20 leaderboard — never one request per market. A cron job rewrites it in Supabase Storage every 2 seconds; Storage sits behind a CDN, and Supabase meters **egress, not request count**. 1.8M polls × ~900 B ≈ 1.6 GB against a 5 GB cached-egress allowance. Send `If-None-Match` and most responses become 304s, dropping it to ~0.45 GB.

**Lane C — trades.** The browser calls the Postgres RPC directly via `supabase-js` with the user's JWT. **Zero Vercel function invocations.** All validation and pricing happen inside a `SECURITY DEFINER` Postgres function, so "direct from the browser" is not a security hole — the client can't do anything the function doesn't let it do.

The 2-second staleness in Lane B is real but harmless: your own trade returns the new price synchronously from the RPC, so *your* action always feels instant. Only other people's trades arrive on a delay, and 2s is well inside what reads as live.

### Ship it in two stages

Stage 2 is what gets you to 1000 users, but it isn't what gets you to a working product. Build in this order:

- **Stage 1 (day 1–3):** prices come from a Next.js route handler with `Cache-Control: s-maxage=5, stale-while-revalidate=30`. Good to ~250 concurrent. Everything else is final.
- **Stage 2 (half a day, before launch):** flip the price feed to the Storage snapshot. It's a one-file change on the client — swap the fetch URL — plus the Edge Function and cron job. Do this the week *before* the election, not the night of.

---

## 3. Why LMSR

An order book is the honest Kalshi clone and the wrong choice here. With ~400 traders, a limit book is empty: you open the page, see no bids, and leave. You'd also be writing a matching engine, order lifecycle, and cancellation logic — two weeks minimum, and the concurrency is genuinely hard.

Hanson's Logarithmic Market Scoring Rule gives you a counterparty that is *always* there, from the first second, in about 40 lines of SQL.

**Cost function** over outcome share vector **q** with liquidity parameter *b*:

```
C(q) = b · ln( Σ exp(qᵢ / b) )
```

**Price** of outcome *i* (these always sum to 1, so they read directly as probabilities):

```
pᵢ = exp(qᵢ/b) / Σ exp(qⱼ/b)
```

**Cost of buying Δ shares** of outcome *i* is just the difference: `C(q + Δeᵢ) − C(q)`. Each winning share pays out 1 point at resolution. Selling is buying a negative quantity — same formula, no extra code path — and the cost comes out negative, meaning you receive points.

**Bounded loss.** The market maker's maximum possible subsidy is `b · ln(N)` for N outcomes. That is the entire downside, known in advance, and since this is play money it's a leaderboard-fairness parameter rather than a real cost. I verified this numerically: driving a binary market from 0.50 to 0.99 took 13,800 shares bought for 11,751 points, paying out 13,800 — a house loss of 2,049 against the bound of `3000 · ln 2 = 2,079`. Tight and correct.

**Numerical stability.** Never compute `exp(q/b)` directly; `q` grows without bound and you get `inf` and then `NaN` prices, which in a market means silently wrong money. Always subtract `max(qⱼ)/b` first. Verified stable at q = 10⁶.

### Choosing *b*

*b* is the only knob that matters for feel. It controls how far a trade moves the price. With a 1000-point starting grant:

| *b* | 100 pts buys | 500 pts buys | 2000 pts buys |
|---|---|---|---|
| 1,000 | 0.500 → 0.525 | 0.500 → 0.622 | 0.500 → 0.881 |
| **3,000** | 0.500 → 0.508 | 0.500 → 0.542 | 0.500 → 0.661 |
| 10,000 | 0.500 → 0.502 | 0.500 → 0.512 | 0.500 → 0.550 |

**b = 3000 is the default.** A casual 500-point bet nudges the price four points — visible, satisfying, not silly. A 2000-point conviction bet moves it 16 points. At b = 1000 a single person can slam the market to 88% and it stops meaning anything; at b = 10000 nothing you do matters and it feels dead.

Set *b* per market. Use 5000–8000 for the headline race that everyone will trade, 2000 for a niche question. Rule of thumb: `b ≈ 5% of the total points you expect to circulate through that market`.

---

## 4. Data model

Six tables. Money is `numeric`, share vectors are `double precision` (LMSR needs `exp`/`ln`; costs are rounded to 4 dp on the way out).

| Table | Purpose |
|---|---|
| `profiles` | one row per user, mirrors `auth.users`, holds `balance` and `is_admin` |
| `markets` | question, `status`, liquidity `b`, `closes_at`, resolution fields |
| `outcomes` | one row per tradeable outcome, holds `q` (shares outstanding) |
| `positions` | `(user_id, outcome_id) → shares`, no shorting |
| `trades` | immutable tape; every fill with price before/after and resulting balance |
| `admin_log` | append-only record of every market creation, close, and resolution |

`admin_log` exists specifically because of §0. If a candidate is anywhere near this system, every privileged action needs an immutable trail you can point at.

Derived, never stored: **net worth = cash + Σ (shares × current price)**. Computed client-side from the snapshot the browser already has, so the leaderboard costs zero database reads per viewer.

---

## 5. Correctness under concurrency

This is where a naive prediction market loses money, so it's worth being precise.

Every trade takes a `SELECT ... FOR UPDATE` on the **market row** first. That serialises all trades on a given market — which is exactly right, because LMSR pricing is path-dependent: two concurrent buyers must be priced one after the other, not both against the same starting `q`. Read-modify-write on `q` without the lock is the classic bug that lets two people buy the same shares at the same price.

Serialisation costs nothing here. A trade transaction is 3–5 ms, so one market sustains 200+ trades/sec against an expected peak of ~7/sec across all markets.

**Lock ordering is fixed everywhere: market → profile.** Resolution takes the same market lock before touching balances. One order, no deadlocks.

Three further safeguards:

- `CHECK (balance >= 0)` on `profiles`, so even a logic bug can't mint points.
- A slippage guard: the client sends `p_max_cost`; if the price moved while the request was in flight, the trade aborts instead of silently costing more.
- No `INSERT`/`UPDATE`/`DELETE` RLS policies on any table. Every write goes through a `SECURITY DEFINER` function. Even with the anon key in the browser and a forged request, there is no path to writing a row directly.

---

## 6. Auth and anti-abuse

Google sign-in, restricted to `@pilani.bits-pilani.ac.in`, enforced in **four independent layers** — because layers 1 and 2 are the ones people usually stop at, and both are bypassable.

1. `hd=pilani.bits-pilani.ac.in` on the OAuth request. **UX only.** It filters Google's account picker. It is a hint, and a crafted request ignores it. Never rely on this.
2. A **Before User Created** auth hook that rejects any signup whose email domain isn't the campus domain. Hard block at the door.
3. A trigger on profile creation that raises on a bad domain. Catches anything that got past 2.
4. **Every RLS policy and the trade RPC call `is_campus_user()`**, which re-checks `auth.jwt() ->> 'email'` against the domain *and* requires `email_verified`. This is the one that actually holds. Even if layers 1–3 are misconfigured or the hook isn't available on your plan, a non-campus account can read nothing and trade nothing.

**Multi-accounting** — the thing that destroys play-money leaderboards — is largely solved by this: one campus Google account per human, and the signup grant is tied to it. Add a unique constraint on email and store the BITS ID parsed from the local part.

**Identity and privacy.** Campus emails are of the form `f2023xxxx@…`, so the local part identifies the person. Let users choose a display name at onboarding and show that on the public tape and leaderboard, not the email or ID.

---

## 7. Free-tier budget

Assumes 1000 concurrent users, a 2-hour peak, ~6000 trades.

| Resource | Allowance | Projected | Headroom |
|---|---|---|---|
| Vercel edge requests | 1M / mo | ~200k | 5× |
| Vercel function invocations | 1M / mo | ~0 (Lane C bypasses Vercel) | ∞ |
| Vercel fast data transfer | 100 GB / mo | < 2 GB | 50× |
| Supabase cached egress | 5 GB / mo | 1.6 GB (0.45 GB with ETags) | 3–11× |
| Supabase DB size | 500 MB | < 5 MB | 100× |
| Supabase MAU | 50,000 | ~1,000 | 50× |
| Supabase Edge Function calls | 500k / mo | ~5.4k (2s cron × 3h) | 90× |
| Supabase Realtime connections | 200 | **0 — deliberately unused** | — |

Two operational traps:

- **Free Supabase projects pause after 1 week of inactivity.** If you build this in September for an October election, it will be asleep on election day. Put a daily cron ping on it, or open the dashboard once a week.
- **Vercel's Hobby plan is for personal, non-commercial use.** Play money and no revenue keeps you inside it. The moment there's a sponsor, an entry fee, or ads, you need Pro. This is a second reason — beyond Indian gambling law, under which real-money betting on an election outcome is straightforwardly illegal — that the play-money decision was the right one.

---

## 8. Timeline

Realistic for one person who already knows React.

| Day | Work |
|---|---|
| **1** | Supabase project, full schema + RLS, LMSR functions, `execute_trade`. Test it entirely from the SQL editor — no UI. Get the math right before anything is pretty. |
| **2** | Next.js + Google auth with the four-layer domain lock, market list, market detail with a price chart, buy/sell panel wired to the RPC. |
| **3** | Portfolio, leaderboard, live trade tape, admin panel (create / close / resolve / void), onboarding grant. |
| **4** | Stage-2 snapshot: Edge Function, Storage bucket, 2s cron, client flips to the CDN URL. Load test. |
| **5** | Seed markets, rules page, resolution criteria written down *in advance*, mobile polish, and a full dry run with 20 friends. |

The day-1 discipline matters most. A market maker with a pricing bug that only shows up under concurrency is far more painful to debug through a UI than through `psql`.

---

## 9. Deliberately out of scope for v1

Limit orders. Multi-outcome markets beyond a simple categorical. Comments. Notifications. Market creation by users. Real-time charts of other people's positions. Mobile app. Fractional share display below 2 dp.

Add them after an election has actually run on it.

---

## 10. Failure modes worth pre-deciding

- **A race gets scrapped or postponed.** You need a `void` status that refunds every trader at cost, not at the last price. Build it in v1; deciding it under pressure is how you get accused of favouritism.
- **The result is disputed.** Write the resolution source into the market description before it opens: "resolves to the result declared by the Election Commission on the SWD notice board." No source, no market.
- **Someone finds a way to mint points.** The `CHECK (balance >= 0)` constraint plus the `trades` tape means you can always reconstruct every balance from scratch and diff it. Write that reconciliation query on day 1 and run it hourly on election day.
- **Everyone signs up in the last 10 minutes.** Signup is the one path that touches Postgres per user. 1000 signups in 10 minutes is ~2/s — fine — but do a seeded pre-launch so it isn't 1000 in 60 seconds.

---

*Sources for platform limits: [Vercel Limits](https://vercel.com/docs/limits), [Vercel Pricing](https://vercel.com/pricing), [Supabase Pricing](https://supabase.com/pricing), [Before User Created Hook](https://supabase.com/docs/guides/auth/auth-hooks/before-user-created-hook), [Supabase Cron](https://supabase.com/docs/guides/cron).*
