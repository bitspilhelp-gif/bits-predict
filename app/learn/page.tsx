import Link from "next/link";
import { Logo } from "@/components/Logo";

export const metadata = {
  title: "How It Works · BITS Predict",
  description: "How BITS Predict works, how odds are calculated using LMSR, how to trade, and the full ruleset.",
};

const ACCENTS = {
  acid: { text: "text-acid", border: "border-acid" },
  cyan: { text: "text-cyan", border: "border-cyan" },
  violet: { text: "text-violet", border: "border-violet" },
  crimson: { text: "text-crimson", border: "border-crimson" },
} as const;

const STEPS = [
  { title: "Select a market", body: "Browse SU Elections, Bhawan H-Reps, Mess Reps, or Day Scholar races from the dashboard." },
  { title: "Choose a candidate & mode", body: "Buy the outcome you believe will win, or sell existing shares to take profits early." },
  { title: "Enter points", body: "Type an amount or use the preset chips (+50, +100, +250, MAX). The preview shows expected shares and payout." },
  { title: "Confirm", body: "Click Buy to execute. Your position and balance update instantly." },
];

function SectionHeading({
  number,
  title,
  accent,
}: {
  number: string;
  title: string;
  accent: keyof typeof ACCENTS;
}) {
  return (
    <div className="flex items-end gap-3">
      <span className={`font-mono text-2xl font-bold leading-none ${ACCENTS[accent].text} opacity-50`}>
        {number}
      </span>
      <h2 className={`flex-1 border-b-2 ${ACCENTS[accent].border} pb-1.5 text-base font-bold uppercase tracking-tight text-foreground`}>
        {title}
      </h2>
    </div>
  );
}

export default function LearnPage() {
  return (
    <main className="mx-auto max-w-3xl space-y-10 p-4 py-10">
      {/* Hero */}
      <div className="space-y-5">
        <div className="flex h-1 w-full gap-px">
          <div className="flex-1 bg-acid" />
          <div className="flex-1 bg-cyan" />
          <div className="flex-1 bg-violet" />
          <div className="flex-1 bg-crimson" />
        </div>
        <div className="flex items-center gap-4">
          <Logo size={56} className="shrink-0 text-acid" />
          <div>
            <span className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-cyan">
              Guide &amp; Rules
            </span>
            <h1 className="mt-1 text-3xl font-bold uppercase tracking-tight text-foreground">
              How BITS Predict Works
            </h1>
            <p className="mt-1.5 max-w-md font-mono text-xs leading-relaxed text-steel">
              Everything in one place: how odds work, how to trade, and the full ruleset. No fine print elsewhere.
            </p>
          </div>
        </div>
      </div>

      {/* 1. What This Is */}
      <section className="space-y-3">
        <SectionHeading number="01" title="What This Is" accent="acid" />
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

      {/* 2. Understanding Prices */}
      <section className="space-y-3">
        <SectionHeading number="02" title="Market Prices & Probabilities" accent="cyan" />
        <p className="font-mono text-xs leading-relaxed text-steel">
          Every candidate is priced between <strong className="text-foreground">0% and 100%</strong>.
          The sum of all candidate prices in a market always equals 100% — the price is what the
          market currently thinks the odds are.
        </p>
        <div className="border-2 border-white/20 bg-white/5 p-4 font-mono text-xs">
          <div className="flex items-center justify-between border-b border-white/10 pb-2">
            <span className="text-steel">Pulkit is trading at</span>
            <strong className="text-foreground">35%</strong>
          </div>
          <div className="flex items-center justify-between border-b border-white/10 py-2">
            <span className="text-steel">Buying 1 share costs</span>
            <strong className="text-foreground">≈0.35 pts</strong>
          </div>
          <div className="flex items-center justify-between pt-2">
            <span className="text-steel">If Pulkit wins</span>
            <strong className="text-acid">pays 1.00 pt (+0.65 profit)</strong>
          </div>
          <div className="flex items-center justify-between pt-1.5">
            <span className="text-steel">If Pulkit loses</span>
            <strong className="text-crimson">expires at 0.00 pts</strong>
          </div>
        </div>
      </section>

      {/* 3. LMSR */}
      <section className="space-y-3">
        <SectionHeading number="03" title="The Automated Market Maker (LMSR)" accent="violet" />
        <p className="font-mono text-xs leading-relaxed text-steel">
          BITS Predict uses Robin Hanson&apos;s{" "}
          <strong className="text-foreground">Logarithmic Market Scoring Rule</strong> to price
          every outcome automatically — not by matching buyers with sellers, so you can always buy
          or sell instantly, and the price moves against you as you trade.
        </p>

        <div className="border-2 border-violet bg-violet/5 p-5 text-center shadow-brutal">
          <p className="font-mono text-base text-violet sm:text-lg">
            p<sub>i</sub> = e<sup>q<sub>i</sub>/b</sup> / Σ e<sup>q<sub>j</sub>/b</sup>
          </p>
          <p className="mt-2 font-mono text-[10px] uppercase tracking-wider text-steel">
            Hanson&apos;s Logarithmic Market Scoring Rule
          </p>
        </div>

        <ul className="space-y-1.5 font-mono text-xs leading-relaxed text-steel">
          <li>
            <strong className="text-foreground">Instant execution</strong> — the market maker fills
            every order immediately, no waiting for a counterparty.
          </li>
          <li>
            <strong className="text-foreground">Coupled odds</strong> — buying one candidate raises
            their price and automatically lowers the others, so probabilities stay consistent.
          </li>
          <li>
            <strong className="text-foreground">Bounded price impact</strong> — large trades move
            prices smoothly according to the market&apos;s liquidity parameter (
            <span className="text-foreground">b</span>).
          </li>
        </ul>
        <a
          href="https://mason.gmu.edu/~rhanson/mktscore.pdf"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-block font-mono text-xs text-violet hover:text-foreground"
        >
          Go deeper: Hanson&apos;s original LMSR paper ↗
        </a>
      </section>

      {/* 4. How to Trade — connected step flow */}
      <section className="space-y-3">
        <SectionHeading number="04" title="How to Place a Trade" accent="crimson" />
        <ol>
          {STEPS.map((step, i) => (
            <li key={step.title} className="flex gap-4">
              <div className="flex flex-col items-center">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center border-2 border-crimson bg-black font-mono text-xs font-bold text-crimson">
                  {i + 1}
                </span>
                {i < STEPS.length - 1 && <span className="w-px flex-1 bg-white/15" />}
              </div>
              <div className={i < STEPS.length - 1 ? "pb-6 pt-1.5" : "pt-1.5"}>
                <strong className="font-mono text-xs font-bold uppercase text-foreground">{step.title}</strong>
                <p className="mt-0.5 font-mono text-xs leading-relaxed text-steel">{step.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* 5. Resolution & Voided Markets */}
      <section className="space-y-3">
        <SectionHeading number="05" title="Resolution & Voided Markets" accent="acid" />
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

      {/* 6. Who Runs This */}
      <section className="space-y-3">
        <SectionHeading number="06" title="Who Runs This" accent="cyan" />
        <p className="font-mono text-xs leading-relaxed text-steel">
          This market is operated independently of any candidate or campaign. Admin actions
          (creating, closing, resolving, and voiding markets) are logged and auditable.
        </p>
      </section>

      {/* 7. Prizes */}
      <section className="space-y-3">
        <SectionHeading number="07" title="Prizes" accent="violet" />
        <p className="font-mono text-xs leading-relaxed text-steel">
          The top 4 traders on the <strong className="text-foreground">Leaderboard</strong> when
          the election period ends each win a can of Diet Coke.
        </p>
      </section>

      {/* CTA */}
      <div className="flex flex-col items-center gap-3 border-2 border-acid bg-acid/5 p-6 text-center shadow-brutal-acid">
        <p className="font-mono text-sm text-foreground">Ready to test your election foresight?</p>
        <Link
          href="/"
          className="border-2 border-acid bg-acid px-5 py-2.5 font-mono text-xs font-bold uppercase text-black shadow-brutal-acid transition-transform hover:-translate-x-0.5 hover:-translate-y-0.5"
        >
          View Election Markets →
        </Link>
      </div>
    </main>
  );
}
