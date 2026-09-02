"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useSnapshot } from "@/lib/useSnapshot";
import { formatPrice } from "@/lib/format";
import type { Snapshot } from "@/lib/types";

type Direction = "up" | "down" | "flat";

// A live odds ticker, not a trade-by-trade tape. Streaming individual
// trades would mean either a new RLS-gated query (invisible to
// signed-out visitors — exactly who a marquee is meant to hook) or, if
// sourced from the public snapshot, showing nothing between polls on a
// quiet market. Prices always have something to show and this rides the
// snapshot poll every other page already shares — zero incremental
// requests (ARCHITECTURE.md §2 Lane B).
export default function TickerTape({ initialSnapshot }: { initialSnapshot?: Snapshot }) {
  const { snapshot } = useSnapshot(initialSnapshot);

  // "Store info from previous render" pattern (see React docs on useState)
  // rather than a ref: direction-vs-last-poll is real render output (the
  // ▲/▼), and reading a ref during render to produce it is exactly what
  // React's ref-purity rule blocks. Comparing tracked state during render
  // and adjusting it inline — same trick MarketDetail.tsx uses for
  // `lastSnapshotAt` — keeps this pure without an effect round-trip.
  const [lastSnapshotAt, setLastSnapshotAt] = useState(snapshot?.generated_at);
  const [prevPrices, setPrevPrices] = useState<Map<string, number>>(new Map());
  const [dirById, setDirById] = useState<Map<string, Direction>>(new Map());

  if (snapshot && snapshot.generated_at !== lastSnapshotAt) {
    const nextDir = new Map<string, Direction>();
    const nextPrices = new Map<string, number>();
    for (const m of snapshot.markets) {
      for (const o of m.outcomes) {
        const prev = prevPrices.get(o.id);
        nextDir.set(o.id, prev === undefined || o.price === prev ? "flat" : o.price > prev ? "up" : "down");
        nextPrices.set(o.id, o.price);
      }
    }
    setLastSnapshotAt(snapshot.generated_at);
    setDirById(nextDir);
    setPrevPrices(nextPrices);
  }

  const items = useMemo(() => {
    const markets = snapshot?.markets.filter((m) => m.status === "open") ?? [];
    const rows: { key: string; label: string; pct: string; dir: Direction }[] = [];

    for (const m of markets) {
      for (const o of m.outcomes) {
        rows.push({
          key: o.id,
          label: `${m.question} — ${o.label}`,
          pct: formatPrice(o.price),
          dir: dirById.get(o.id) ?? "flat",
        });
      }
    }
    return rows;
  }, [snapshot, dirById]);

  // Keep scroll speed constant (px/s) regardless of how many markets are
  // open — a fixed animation-duration gets faster every time a market is
  // added, which is what made this feel too fast. Measuring/mutating the
  // DOM belongs in an effect, not render, so this can't hit the same
  // ref-purity issue as the direction tracking above.
  const trackRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;

    const PIXELS_PER_SECOND = 100;
    const update = () => {
      // The track is two duplicated copies of `items`; a full seamless
      // loop only travels half its width (translateX(-50%)).
      const distance = el.scrollWidth / 2;
      const duration = Math.max(20, distance / PIXELS_PER_SECOND);
      el.style.setProperty("--marquee-duration", `${duration}s`);
    };

    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, [items]);

  if (items.length === 0) {
    return (
      <div className="w-full overflow-hidden border-b-2 border-white bg-black py-1.5">
        <p className="whitespace-nowrap px-4 font-mono text-[11px] tracking-wider text-steel">
          BITS PREDICT // ELECTION MARKETS LIVE // NO OPEN MARKETS YET
        </p>
      </div>
    );
  }

  const dirColor = { up: "text-acid", down: "text-crimson", flat: "text-foreground" } as const;
  const dirArrow = { up: "▲", down: "▼", flat: "●" } as const;

  return (
    <div className="w-full overflow-hidden border-b-2 border-white bg-black py-1.5">
      <div
        ref={trackRef}
        className="flex w-max animate-marquee gap-10 font-mono text-[11px] tracking-wide whitespace-nowrap"
      >
        {[...items, ...items].map((item, i) => (
          <span key={`${item.key}-${i}`} className="flex items-center gap-2 text-steel">
            <span className="text-foreground">{item.label}</span>
            <b className={dirColor[item.dir]}>
              {item.pct} {dirArrow[item.dir]}
            </b>
          </span>
        ))}
      </div>
    </div>
  );
}
