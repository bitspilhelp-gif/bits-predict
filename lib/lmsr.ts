/**
 * Client-side LMSR math. Must mirror supabase/migrations/0002_lmsr.sql
 * exactly, max-subtraction included — this is only used for instant local
 * preview while the user drags a slider. The committed number always comes
 * from `quote_trade` / `execute_trade` in Postgres; this never decides real
 * money, only what the UI shows before that round trip resolves.
 *
 * Indexing note: `idx` here is a 0-based index into `q` (array position),
 * matching outcome `ord`. This is a JS array, not a Postgres 1-indexed
 * array — there is no cross-index-base concern because the app never calls
 * the SQL lmsr_* functions positionally from the client; it only ever
 * passes outcome UUIDs to quote_trade / execute_trade.
 */

export function lmsrCost(q: number[], b: number): number {
  const m = Math.max(...q) / b;
  let s = 0;
  for (const x of q) s += Math.exp(x / b - m);
  return b * (m + Math.log(s));
}

export function lmsrPrice(q: number[], b: number, idx: number): number {
  const m = Math.max(...q) / b;
  let s = 0;
  for (const x of q) s += Math.exp(x / b - m);
  return Math.exp(q[idx] / b - m) / s;
}

/** Cost of trading `delta` shares (positive = buy, negative = sell) of outcome `idx`. */
export function costOfDelta(q: number[], b: number, idx: number, delta: number): number {
  const q1 = q.slice();
  q1[idx] += delta;
  return lmsrCost(q1, b) - lmsrCost(q, b);
}

export type TradePreview = {
  shares: number;
  cost: number;
  avgPrice: number;
  priceBefore: number;
  priceAfter: number;
};

/**
 * Solves for the number of shares `points` will buy, by binary search on
 * costOfDelta (which is monotonic in delta). 40 iterations, per spec —
 * comfortably enough precision for a UI preview.
 */
export function sharesForPoints(
  q: number[],
  b: number,
  idx: number,
  points: number
): TradePreview {
  const priceBefore = lmsrPrice(q, b, idx);

  if (points <= 0) {
    return { shares: 0, cost: 0, avgPrice: priceBefore, priceBefore, priceAfter: priceBefore };
  }

  let lo = 0;
  let hi = 1;
  while (costOfDelta(q, b, idx, hi) < points && hi < 1e9) {
    hi *= 2;
  }
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    if (costOfDelta(q, b, idx, mid) < points) {
      lo = mid;
    } else {
      hi = mid;
    }
  }
  const shares = (lo + hi) / 2;
  const cost = costOfDelta(q, b, idx, shares);
  const q1 = q.slice();
  q1[idx] += shares;
  const priceAfter = lmsrPrice(q1, b, idx);

  return { shares, cost, avgPrice: shares > 0 ? cost / shares : priceBefore, priceBefore, priceAfter };
}

/** Preview for buying an exact number of shares (delta is positive). */
export function previewBuy(q: number[], b: number, idx: number, shares: number): TradePreview {
  const priceBefore = lmsrPrice(q, b, idx);
  const delta = Math.abs(shares);
  const cost = costOfDelta(q, b, idx, delta);
  const q1 = q.slice();
  q1[idx] += delta;
  const priceAfter = lmsrPrice(q1, b, idx);
  return {
    shares: delta,
    cost,
    avgPrice: delta > 0 ? cost / delta : priceBefore,
    priceBefore,
    priceAfter,
  };
}

/** Preview for selling an exact number of shares (delta is negative). */
export function previewSell(q: number[], b: number, idx: number, shares: number): TradePreview {
  const priceBefore = lmsrPrice(q, b, idx);
  const delta = -Math.abs(shares);
  const cost = costOfDelta(q, b, idx, delta); // negative: proceeds
  const q1 = q.slice();
  q1[idx] += delta;
  const priceAfter = lmsrPrice(q1, b, idx);
  return {
    shares: delta,
    cost,
    avgPrice: shares > 0 ? -cost / shares : priceBefore,
    priceBefore,
    priceAfter,
  };
}
