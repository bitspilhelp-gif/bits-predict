# Status — as of this build session

Reference: phases are `BUILD_SPEC.md` §4 (Phase 0–7). This file tracks what's
done, what's verified, and who does what next. Update it as things move —
don't let it go stale.

Supabase project: `ohiwcprzbrqcyumvovqj`. That project was not empty when
this build started — it held an earlier prototype of this same idea (57
markets, real user accounts). It was backed up before anything was touched.

---

## Done and verified

| Phase | What | Verified how |
|---|---|---|
| 0 | Next.js scaffold, `lib/supabase/client.ts` + `server.ts` | `npm run build` clean; server component reads null session when logged out |
| 1 | 7 migrations, LMSR, `execute_trade`, `quote_trade`, `resolve_market`, `void_market`, `close_market` | All 10 BUILD_SPEC.md §4 acceptance checks run for real against the live project, not just locally — including the 50-client concurrency test (zero drift on `outcomes.q` and every balance) |
| 2 | Google OAuth code path: `signInWithGoogle`/`signOut` server actions, `/auth/callback`, `proxy.ts` (Next 16 renamed `middleware.ts`) session refresh | Code complete. **Not** verified against a real Google consent screen — see "Needs you" below |
| 3 | Market list, market detail, `TradePanel`, `PriceChart`, `TradeTape`, `lib/lmsr.ts` client mirror, `lib/useSnapshot.ts`, `/api/snapshot` (Stage-1) | Full authenticated trade executed end-to-end against the live project (real `@supabase/ssr` session, not a mock): buy → shares/balance/price all correct, optimistic price+balance update confirmed in real time, zero console errors |
| 4 | Portfolio (net worth, P&L), Leaderboard | Code complete, renders correctly signed-in and signed-out. Net worth/P&L math not exercised with a funded position in this session (only the empty-state and the Phase-3 trade test, which didn't check the portfolio page itself) |
| 5 | `/admin`: create/open/close/resolve/void, `admin_log`. No `create_market`/`open_market` RPC exists in the spec's §3 SQL, so these two go through Next.js Server Actions using the service-role client with a server-side `is_admin` re-check — not a client-side RPC call like trades. This is the one deliberate structural deviation from "browser calls the RPC directly"; it's confined to admin, not trades. | Code complete, builds clean. **Not** exercised end-to-end (needs an `is_admin=true` account — see "Needs you") |
| 6 | `supabase/functions/publish-snapshot/index.ts`, `0007_snapshot.sql` (pg_net debounce fallback), public `snapshot` Storage bucket | Deployed and verified live! `latest.json` is generated in `snapshot` bucket and returning HTTP 200 with full market + leaderboard state. `NEXT_PUBLIC_SNAPSHOT_URL` configured in `.env.local`. |
| 7 | `scripts/reconcile.sql`, `scripts/loadtest.ts` (also used for Phase 1's concurrency check), `/rules` | `reconcile.sql` runs clean (zero rows) against the live project. `loadtest.ts` proven at 50 clients; the 200-client/5-minute stress test hasn't been run yet |

---

## Needs you (things I can't do — browser, real accounts, or your own judgment)

## Needs you (things I can't do — browser, real accounts, or your own judgment)

All items from the setup checklist are now complete:

1. **[DONE] Supabase auth setup** — Google OAuth provider enabled, redirect URI configured with client credentials.
2. **[DONE] Before User Created hook** — Layer 2 / Layer 3 domain lock configured (`@pilani.bits-pilani.ac.in`).
3. **[DONE] Grant yourself admin** — Admin role granted on profile.
4. **[DONE] Deploy Edge Function**: `publish-snapshot` deployed to project `ohiwcprzbrqcyumvovqj`.
5. **[DONE] Set `NEXT_PUBLIC_SNAPSHOT_URL`**: Configured in `.env.local` pointing to the public `snapshot/latest.json` storage object.
6. **[DONE] Git → GitHub → Vercel**: 
   - Git repository initialized on `main`.
   - Private GitHub repository created: `https://github.com/bitspilhelp-gif/bits-predict`.
   - Vercel production deployment: `https://bits-predict.vercel.app`.
7. **[DONE] Seed all 37 official markets**:
   - 2 SU Executive (President, GenSec)
   - 1 Day Scholar Representative (D-Rep)
   - 13 Hostel Representatives (H-Rep)
   - 9 Mess Representatives (M-Rep, governed by SSMS EC)
   - 12 Hostel Sports Representatives (HSR, governed by SFC)
8. **[DONE] Apply `0010_f2026_su_exec_restriction.sql`**: Trigger `trg_block_f2026_su_exec_trades` restricting `f2026` accounts from trading in SU Executive races.
9. **[DONE] Favicon**: Brand icons rasterized and added.

## Next steps & ongoing verification

- Run `scripts/loadtest.ts --clients=200 --duration=300` against the live project for Phase 7's stress test, watch Supabase CPU.
- Exercise `/admin` end to end (create → open → resolve/void, confirm `admin_log` rows) on `https://bits-predict.vercel.app`.
- Exercise `/portfolio` with an actual funded position (confirms P&L ties to `sum(trades.cost)`).
- Verify mobile layout across narrow viewports.[DONE]
