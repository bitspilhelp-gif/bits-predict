import type { ReactNode } from "react";
import { Logo } from "@/components/Logo";

const ACCENTS = {
  acid: { text: "text-acid", border: "border-acid" },
  cyan: { text: "text-cyan", border: "border-cyan" },
  violet: { text: "text-violet", border: "border-violet" },
  crimson: { text: "text-crimson", border: "border-crimson" },
} as const;

const RULES: { title: string; accent: keyof typeof ACCENTS; body: ReactNode }[] = [
  {
    title: "What this is",
    accent: "acid",
    body: (
      <>
        A play-money prediction market, open to holders of a{" "}
        <code className="border border-white/20 bg-white/5 px-1 py-0.5 text-foreground">
          @pilani.bits-pilani.ac.in
        </code>{" "}
        Google account. Every new account starts with{" "}
        <strong className="text-foreground">10,000 points</strong>. Points are not money, cannot
        be bought or withdrawn, and have no value outside this site.
      </>
    ),
  },
  {
    title: "How prices work",
    accent: "cyan",
    body: (
      <>
        Each market is priced by an automated market maker (LMSR), not by matching buyers with
        sellers — you can always buy or sell, and the price moves against you as you trade. The
        price of an outcome is what the market currently thinks its probability is; it moves with
        every trade and settles at 1 point per share for whichever outcome is declared the winner,
        0 for every other outcome.
      </>
    ),
  },
  {
    title: "Resolution",
    accent: "violet",
    body: (
      <>
        Every market states its resolution source before it opens — check the market page.
        Markets are resolved strictly according to that stated source once the outcome is known.
        If a market&apos;s resolution source is ambiguous or contested, the operators will post a
        ruling before resolving.
      </>
    ),
  },
  {
    title: "Voided markets",
    accent: "crimson",
    body: (
      <>
        If a race is cancelled, postponed, or otherwise can&apos;t be fairly resolved, the market
        is voided: every trader is refunded exactly what they paid, in net — not the last traded
        price. Voiding is a last resort, not a way to undo an unpopular result.
      </>
    ),
  },
  {
    title: "Who runs this",
    accent: "acid",
    body: (
      <>
        {/* TODO: fill in the operating body / neutral committee before launch,
            per ARCHITECTURE.md §0 (conflict-of-interest). */}
        This market is operated independently of any candidate or campaign. Admin actions
        (creating, closing, resolving, and voiding markets) are logged and auditable.
      </>
    ),
  },
  {
    title: "Fair use",
    accent: "cyan",
    body: (
      <>
        One account per person. Points have no cash value, so there is no real-money gambling
        here — this is a forecasting tool, not a betting product.
      </>
    ),
  },
  {
    title: "Prizes",
    accent: "violet",
    body: (
      <>
        The top 4 traders on the <strong className="text-foreground">Leaderboard</strong> when
        the election period ends each win a can of Diet Coke.
      </>
    ),
  },
];

function StatTile({ label, accent }: { label: string; accent: keyof typeof ACCENTS }) {
  return (
    <div className={`border-2 ${ACCENTS[accent].border} bg-black px-3 py-2 text-center`}>
      <span className={`font-mono text-[11px] font-bold uppercase tracking-wider ${ACCENTS[accent].text}`}>
        {label}
      </span>
    </div>
  );
}

export default function RulesPage() {
  return (
    <main className="mx-auto max-w-2xl space-y-6 p-4">
      {/* Header */}
      <div className="flex items-center gap-4 border-b-2 border-white pb-4">
        <Logo size={48} className="shrink-0 text-acid" />
        <div>
          <h1 className="text-3xl font-bold uppercase tracking-tight text-foreground">Rules</h1>
          <p className="mt-0.5 font-mono text-xs text-steel">The whole ruleset. No fine print elsewhere.</p>
        </div>
      </div>

      {/* TL;DR stat strip */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <StatTile label="10K PTS START" accent="acid" />
        <StatTile label="LMSR PRICING" accent="cyan" />
        <StatTile label="1 ACCOUNT / PERSON" accent="violet" />
        <StatTile label="FULLY AUDITABLE" accent="crimson" />
      </div>

      {/* Rule cards */}
      <div className="space-y-4">
        {RULES.map((rule) => {
          const { text, border } = ACCENTS[rule.accent];
          return (
            <section key={rule.title} className={`border-2 ${border} bg-black p-4 shadow-brutal`}>
              <h2 className={`font-mono text-xs font-bold uppercase tracking-wider ${text}`}>
                {rule.title}
              </h2>
              <p className="mt-2 font-mono text-xs leading-relaxed text-steel">{rule.body}</p>
            </section>
          );
        })}
      </div>
    </main>
  );
}
