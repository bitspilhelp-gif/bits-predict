/**
 * scripts/loadtest.ts
 *
 * Concurrency / load test for execute_trade. Used twice:
 *
 *   Phase 1 acceptance #10 (BUILD_SPEC.md §4): 50 parallel clients hammering
 *   one market, then assert zero drift:
 *     npx tsx scripts/loadtest.ts --clients=50 --trades=10
 *
 *   Phase 7 hardening: 200 concurrent traders for 5 minutes, watched against
 *   Supabase CPU:
 *     npx tsx scripts/loadtest.ts --clients=200 --duration=300
 *
 * How it authenticates as N different "users" without minting N real Google
 * accounts: it connects directly to Postgres (not through PostgREST) and,
 * per connection, does what PostgREST does on every request — `set role
 * authenticated` plus the `request.jwt.claim.sub` / `request.jwt.claims`
 * GUCs — so `auth.uid()` / `auth.jwt()` / RLS / execute_trade all see a real
 * campus-domain JWT. This requires a *session* connection (one TCP
 * connection per simulated client, held open for that client's whole run),
 * not the transaction-mode pooler (port 6543) — pooled connections can't be
 * trusted to keep `SET ROLE` / `SET` session state between statements.
 *
 * Set DATABASE_URL to Postgres's direct connection string (port 5432 on
 * Supabase, not the 6543 pooler). Local dev: point it at a throwaway
 * Postgres 16 with the same schema applied.
 */
import { Client } from "pg";
import { randomUUID } from "node:crypto";

const CAMPUS_DOMAIN = process.env.CAMPUS_DOMAIN ?? "pilani.bits-pilani.ac.in";

function arg(name: string, fallback: string): string {
  const hit = process.argv.find((a) => a.startsWith(`--${name}=`));
  return hit ? hit.split("=").slice(1).join("=") : fallback;
}

// Either DATABASE_URL or the standard PGHOST/PGPORT/PGUSER/PGPASSWORD/
// PGDATABASE vars (pg reads those natively when no connectionString is
// given) — the latter is the more reliable option in environments where
// getaddrinfo mishandles a bracketed IPv6 literal inside a URL string.
const DATABASE_URL = process.env.DATABASE_URL;
if (!DATABASE_URL && !process.env.PGHOST) {
  console.error(
    "Set DATABASE_URL, or PGHOST/PGPORT/PGUSER/PGPASSWORD/PGDATABASE (direct connection, not the pgbouncer pooler)."
  );
  process.exit(1);
}
function pgConfig() {
  return DATABASE_URL ? { connectionString: DATABASE_URL } : {};
}

const CLIENTS = Number(arg("clients", "50"));
const TRADES_PER_CLIENT = arg("duration", "") ? null : Number(arg("trades", "10"));
const DURATION_S = arg("duration", "") ? Number(arg("duration", "0")) : null;
const MARKET_SLUG = arg("market", "loadtest-market");
const STARTING_BALANCE = Number(arg("balance", "1000000")); // generous — the
// point of this test is exercising the lock, not the balance guard.
const CLEANUP = process.argv.includes("--cleanup");

type Outcome = { id: string; ord: number };

async function setup(): Promise<{ marketId: string; outcomes: Outcome[]; userIds: string[] }> {
  const admin = new Client(pgConfig());
  await admin.connect();

  let marketId: string;
  const existing = await admin.query(
    "select id from markets where slug = $1",
    [MARKET_SLUG]
  );
  if (existing.rowCount) {
    marketId = existing.rows[0].id;
    console.log(`Reusing existing market ${MARKET_SLUG} (${marketId})`);
  } else {
    marketId = randomUUID();
    await admin.query(
      `insert into markets (id, slug, question, resolution_source, status, b, closes_at)
       values ($1, $2, 'Load test market', 'n/a — load test only', 'open', 3000, now() + interval '1 day')`,
      [marketId, MARKET_SLUG]
    );
    await admin.query(
      `insert into outcomes (id, market_id, label, ord, q) values
         ($1, $2, 'A', 0, 0), ($3, $2, 'B', 1, 0)`,
      [randomUUID(), marketId, randomUUID()]
    );
    console.log(`Created market ${MARKET_SLUG} (${marketId})`);
  }

  const outcomeRows = await admin.query<Outcome>(
    "select id, ord from outcomes where market_id = $1 order by ord",
    [marketId]
  );

  const userIds: string[] = [];
  for (let i = 0; i < CLIENTS; i++) {
    const id = randomUUID();
    const email = `loadtest+${i}-${Date.now()}@${CAMPUS_DOMAIN}`;
    await admin.query(
      `insert into auth.users (id, email) values ($1, $2) on conflict (id) do nothing`,
      [id, email]
    );
    // handle_new_user() (0006_auth_hook.sql) already auto-created the
    // profile with balance=1000 as a side effect of the auth.users insert
    // above — so this needs ON CONFLICT DO UPDATE, not DO NOTHING, or the
    // STARTING_BALANCE top-up silently no-ops and every user is left at
    // the real signup grant instead.
    await admin.query(
      `insert into profiles (id, email, bits_id, display_name, balance)
       values ($1, $2, $3, $4, $5)
       on conflict (id) do update set balance = excluded.balance`,
      [id, email, `loadtest${i}`, `Loadtest ${i}`, STARTING_BALANCE]
    );
    userIds.push(id);
  }

  await admin.end();
  return { marketId, outcomes: outcomeRows.rows, userIds };
}

async function runClient(
  userId: string,
  outcomes: Outcome[],
  deadline: number | null,
  tradesToRun: number | null
): Promise<{ ok: number; failed: number }> {
  const client = new Client(pgConfig());
  await client.connect();
  await client.query("set role authenticated");
  await client.query("select set_config('request.jwt.claim.sub', $1, false)", [userId]);
  await client.query("select set_config('request.jwt.claims', $1, false)", [
    JSON.stringify({
      sub: userId,
      email: `x@${CAMPUS_DOMAIN}`,
      user_metadata: { email_verified: true },
    }),
  ]);

  let ok = 0;
  let failed = 0;
  let i = 0;
  while (deadline ? Date.now() < deadline : i < (tradesToRun as number)) {
    i++;
    const outcome = outcomes[Math.floor(Math.random() * outcomes.length)];
    // Mostly buy small clips; occasionally try to sell (fails harmlessly if
    // nothing is held — that failure is expected and doesn't count as drift
    // since execute_trade rolls the whole statement back on raise).
    const shares =
      Math.random() < 0.2
        ? -Math.floor(Math.random() * 5 + 1)
        : Math.floor(Math.random() * 20 + 1);
    try {
      await client.query("select execute_trade($1, $2, null)", [outcome.id, shares]);
      ok++;
    } catch {
      failed++;
    }
  }

  await client.end();
  return { ok, failed };
}

async function verify(marketId: string, userIds: string[]) {
  const admin = new Client(pgConfig());
  await admin.connect();

  console.log("\n--- verification ---");
  let drift = false;

  const outcomes = await admin.query(
    "select id, ord, q from outcomes where market_id = $1 order by ord",
    [marketId]
  );
  for (const o of outcomes.rows) {
    const sum = await admin.query(
      "select coalesce(sum(shares), 0) as s from trades where outcome_id = $1",
      [o.id]
    );
    const tradeSum = Number(sum.rows[0].s);
    const q = Number(o.q);
    const diff = Math.abs(tradeSum - q);
    console.log(
      `outcome ${o.ord}: q=${q} sum(trades.shares)=${tradeSum} diff=${diff}`
    );
    if (diff > 1e-6) drift = true;
  }

  let balanceDrift = 0;
  for (const uid of userIds) {
    const bal = await admin.query("select balance from profiles where id = $1", [uid]);
    const cost = await admin.query(
      "select coalesce(sum(cost), 0) as c from trades where user_id = $1",
      [uid]
    );
    const expected = STARTING_BALANCE - Number(cost.rows[0].c);
    const actual = Number(bal.rows[0].balance);
    if (Math.abs(expected - actual) > 0.0001) {
      balanceDrift++;
      console.log(
        `DRIFT user ${uid}: expected ${expected.toFixed(4)}, actual ${actual.toFixed(4)}`
      );
    }
  }
  console.log(
    `balances checked: ${userIds.length}, drift: ${balanceDrift}`
  );
  if (balanceDrift > 0) drift = true;

  console.log(drift ? "\nFAIL: drift detected" : "\nPASS: zero drift");

  if (CLEANUP) {
    await admin.query("delete from trades where market_id = $1", [marketId]);
    await admin.query("delete from positions where market_id = $1", [marketId]);
    await admin.query("delete from profiles where id = any($1::uuid[])", [userIds]);
    await admin.query("delete from auth.users where id = any($1::uuid[])", [userIds]);
    await admin.query("delete from outcomes where market_id = $1", [marketId]);
    await admin.query("delete from markets where id = $1", [marketId]);
    console.log("cleaned up load test rows");
  }

  await admin.end();
  process.exit(drift ? 1 : 0);
}

async function main() {
  console.log(
    `Load test: ${CLIENTS} clients, ${
      DURATION_S ? `${DURATION_S}s duration` : `${TRADES_PER_CLIENT} trades each`
    }, market=${MARKET_SLUG}`
  );
  const { marketId, outcomes, userIds } = await setup();

  const deadline = DURATION_S ? Date.now() + DURATION_S * 1000 : null;
  const start = Date.now();
  const results = await Promise.all(
    userIds.map((uid) => runClient(uid, outcomes, deadline, TRADES_PER_CLIENT))
  );
  const elapsed = (Date.now() - start) / 1000;

  const totalOk = results.reduce((s, r) => s + r.ok, 0);
  const totalFailed = results.reduce((s, r) => s + r.failed, 0);
  console.log(
    `\n${totalOk} trades committed, ${totalFailed} rejected (expected: sells with nothing held), in ${elapsed.toFixed(1)}s`
  );

  await verify(marketId, userIds);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
