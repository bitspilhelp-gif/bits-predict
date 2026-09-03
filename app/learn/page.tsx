import Link from "next/link";
import { Logo } from "@/components/Logo";

export const metadata = {
  title: "How It Works · BITS Predict",
  description: "How BITS Predict works, how odds are calculated using LMSR, how to trade, and the full ruleset.",
};

const STEPS = [
  { title: "Select a market", body: "Browse SU Elections, Bhawan H-Reps, Mess Reps, or Day Scholar races from the dashboard." },
  { title: "Choose a candidate & mode", body: "Buy the outcome you believe will win, or sell existing shares to take profits early." },
  { title: "Enter points", body: "Type an amount or use the preset chips (+50, +100, +250, MAX). The preview shows expected shares and payout." },
  { title: "Confirm", body: "Click Buy to execute. Your position and balance update instantly." },
];

export default function LearnPage() {
  return (
    <main className="mx-auto max-w-3xl space-y-8 p-4 py-8">
      {/* Header */}
      <div className="flex items-center gap-4 border-b-2 border-white pb-5">
        <Logo size={48} className="shrink-0 text-acid" />
        <div>
          <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-cyan">
            Guide &amp; Rules
          </span>
          <h1 className="mt-1 text-2xl font-bold uppercase tracking-tight text-foreground">
            How BITS Predict Works
          </h1>
          <p className="mt-1 font-mono text-xs leading-relaxed text-steel">
            Everything in one place: how odds work, how to trade, and the full ruleset. No fine print elsewhere.
          </p>
        </div>
      </div>

      {/* TL;DR stat strip */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        <div className="border border-acid px-3 py-2 text-center font-mono text-[11px] font-bold uppercase tracking-wider text-acid">
          10,000 Points Grant
        </div>
        <div className="border border-cyan px-3 py-2 text-center font-mono text-[11px] font-bold uppercase tracking-wider text-cyan">
          Prices = Odds
        </div>
        <div className="border border-violet px-3 py-2 text-center font-mono text-[11px] font-bold uppercase tracking-wider text-violet">
          1 Account / Person
        </div>
        <div className="border border-crimson px-3 py-2 text-center font-mono text-[11px] font-bold uppercase tracking-wider text-crimson">
          Fully Auditable
        </div>
        <div className="col-span-2 border border-acid px-3 py-2 text-center font-mono text-[11px] font-bold uppercase tracking-wider text-acid sm:col-span-1">
          100% Anonymous
        </div>
      </div>

      {/* Core Mechanics */}
      <section className="space-y-3">
        <h2 className="text-base font-bold uppercase tracking-tight text-foreground">
          1. What This Is
        </h2>
        <p className="font-mono text-xs leading-relaxed text-steel">
          A play-money prediction market, open to holders of a{" "}
          <code className="border border-white/20 bg-white/5 px-1 py-0.5 text-foreground">
            @pilani.bits-pilani.ac.in
          </code>{" "}
          Google account. Every new account starts with{" "}
          <strong className="text-foreground">10,000 points</strong>. Points are not money, cannot
          be bought or withdrawn, and have no value outside this site — this is a forecasting tool,
          not a betting product. One account per person; your real name and email are never shown
          publicly, only your custom <span className="text-foreground">@username</span>.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-base font-bold uppercase tracking-tight text-foreground">
          2. Understanding Market Prices &amp; Probabilities
        </h2>
        <div className="space-y-3 font-mono text-xs leading-relaxed text-steel">
          <p>
            In each election market, candidate outcomes are priced between{" "}
            <strong className="text-foreground">0% and 100%</strong>. The sum of all candidate
            prices across any market always equals 100%.
          </p>
          <ul className="list-disc space-y-1 pl-5">
            <li>
              If candidate <strong className="text-foreground">Pulkit</strong> is trading at{" "}
              <strong className="text-foreground">35%</strong>, buying 1 share costs approximately 0.35 pts.
            </li>
            <li>
              If Pulkit wins the official election, every share you own of Pulkit pays out{" "}
              <strong className="text-acid">1.00 pt</strong> (a profit of 0.65 pts per share).
            </li>
            <li>
              If Pulkit loses, shares in that outcome expire worth{" "}
              <strong className="text-crimson">0.00 pts</strong>.
            </li>
          </ul>
        </div>
      </section>

      {/* How LMSR Works */}
      <section className="space-y-3">
        <h2 className="text-base font-bold uppercase tracking-tight text-foreground">
          3. The Automated Market Maker (LMSR)
        </h2>
        <div className="space-y-3 font-mono text-xs leading-relaxed text-steel">
          <p>
            BITS Predict uses Robin Hanson&apos;s{" "}
            <strong className="text-foreground">Logarithmic Market Scoring Rule (LMSR)</strong> to
            price all outcomes automatically:{" "}
            <span className="text-cyan">p_i = e^(q_i / b) / ∑ (e^(q_j / b))</span>. Every market is
            priced this way, not by matching buyers with sellers — you can always buy or sell, and
            the price moves against you as you trade. This guarantees:
          </p>
          <ul className="list-disc space-y-1 pl-5">
            <li>
              <strong className="text-foreground">Instant execution:</strong> you never wait for
              another student to take the opposite side — the market maker fills every order immediately.
            </li>
            <li>
              <strong className="text-foreground">Coupled odds:</strong> buying one candidate raises
              their price while automatically lowering the others, so probabilities stay consistent.
            </li>
            <li>
              <strong className="text-foreground">Bounded price impact:</strong> large trades move
              prices smoothly according to the market&apos;s liquidity parameter (
              <span className="text-foreground">b</span>).
            </li>
          </ul>
          <p>
            <a
              href="https://mason.gmu.edu/~rhanson/mktscore.pdf"
              target="_blank"
              rel="noopener noreferrer"
              className="text-violet hover:text-foreground"
            >
              Go deeper: Hanson&apos;s original LMSR paper ↗
            </a>
          </p>
        </div>
      </section>

      {/* How to Trade Step-by-Step */}
      <section className="space-y-3">
        <h2 className="text-base font-bold uppercase tracking-tight text-foreground">
          4. How to Place a Trade
        </h2>
        <ol className="space-y-2 font-mono text-xs leading-relaxed text-steel">
          {STEPS.map((step, i) => (
            <li key={step.title} className="flex gap-2.5">
              <span className="shrink-0 text-acid">{i + 1}.</span>
              <span>
                <strong className="text-foreground">{step.title}</strong> — {step.body}
              </span>
            </li>
          ))}
        </ol>
      </section>

      {/* Resolution, Voiding & Trust */}
      <section className="space-y-3">
        <h2 className="text-base font-bold uppercase tracking-tight text-foreground">
          5. Resolution &amp; Voided Markets
        </h2>
        <div className="space-y-3 font-mono text-xs leading-relaxed text-steel">
          <p>
            Every market states its resolution source before it opens — check the market page.
            Markets close when voting ends; once the Election Commission (EC) officially declares
            results, admins settle the market strictly according to that stated source. If a
            source is ambiguous or contested, operators post a ruling before resolving.
          </p>
          <ul className="list-disc space-y-1 pl-5">
            <li>
              Winning outcome shares automatically pay out{" "}
              <strong className="text-acid">1 pt per share</strong> into your account balance;
              losing shares expire worthless.
            </li>
            <li>
              If NOTA (None of the Above) receives the plurality, the market resolves to the
              &apos;None of the Above&apos; outcome.
            </li>
            <li>
              If a race is cancelled, postponed, or otherwise can&apos;t be fairly resolved, the
              market is <strong className="text-foreground">voided</strong> instead: every trader
              is refunded exactly what they paid, in net — not the last traded price. Voiding is a
              last resort, not a way to undo an unpopular result.
            </li>
          </ul>
        </div>
      </section>

      {/* Who Runs This */}
      <section className="space-y-3">
        <h2 className="text-base font-bold uppercase tracking-tight text-foreground">
          6. Who Runs This
        </h2>
        <p className="font-mono text-xs leading-relaxed text-steel">
          This market is operated independently of any candidate or campaign. Admin actions
          (creating, closing, resolving, and voiding markets) are logged and auditable.
        </p>
      </section>

      {/* Prizes */}
      <section className="space-y-3">
        <h2 className="text-base font-bold uppercase tracking-tight text-foreground">
          7. Prizes
        </h2>
        <p className="font-mono text-xs leading-relaxed text-steel">
          The top 4 traders on the <strong className="text-foreground">Leaderboard</strong> when
          the election period ends each win a can of Diet Coke.
        </p>
      </section>

      <p className="border-t-2 border-white/20 pt-5 font-mono text-xs text-steel">
        Ready to test your election foresight?{" "}
        <Link href="/" className="text-acid hover:text-foreground">
          View election markets →
        </Link>
      </p>
    </main>
  );
}
