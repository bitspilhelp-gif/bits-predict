import Link from "next/link";
import { Logo } from "@/components/Logo";

export const metadata = {
  title: "How It Works · BITS Predict",
  description: "Learn how BITS Predict works, how odds are calculated using LMSR, and how to trade election markets.",
};

export default function LearnPage() {
  return (
    <main className="mx-auto max-w-3xl space-y-8 p-4 py-8">
      {/* Header */}
      <div className="flex items-center gap-4 border-b-2 border-white pb-5">
        <Logo size={48} className="shrink-0 text-acid" />
        <div>
          <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-cyan">
            Guide &amp; Documentation
          </span>
          <h1 className="mt-1 text-2xl font-bold uppercase tracking-tight text-foreground">
            How BITS Predict Works
          </h1>
          <p className="mt-1 font-mono text-xs leading-relaxed text-steel">
            A guide to trading campus election prediction markets, understanding LMSR odds, and climbing the leaderboard.
          </p>
        </div>
      </div>

      {/* Quick Summary Cards */}
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="border-2 border-white/30 bg-black p-4 shadow-brutal">
          <div className="font-mono text-xs font-bold uppercase text-acid">10,000 Points Grant</div>
          <p className="mt-1 font-mono text-xs leading-relaxed text-steel">
            Every BITS student receives 10,000 free starting points upon signing in with their campus email.
          </p>
        </div>
        <div className="border-2 border-white/30 bg-black p-4 shadow-brutal">
          <div className="font-mono text-xs font-bold uppercase text-cyan">Prices = Odds</div>
          <p className="mt-1 font-mono text-xs leading-relaxed text-steel">
            A share price of 45% means the campus consensus estimates a 45% chance that the candidate wins.
          </p>
        </div>
        <div className="border-2 border-white/30 bg-black p-4 shadow-brutal">
          <div className="font-mono text-xs font-bold uppercase text-violet">100% Anonymous</div>
          <p className="mt-1 font-mono text-xs leading-relaxed text-steel">
            Your real name and email are never displayed publicly. Only your custom{" "}
            <span className="text-foreground">@username</span> appears.
          </p>
        </div>
      </div>

      {/* Core Mechanics */}
      <section className="space-y-3">
        <h2 className="text-base font-bold uppercase tracking-tight text-foreground">
          1. Understanding Market Prices &amp; Probabilities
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
          2. The Automated Market Maker (LMSR)
        </h2>
        <div className="space-y-3 font-mono text-xs leading-relaxed text-steel">
          <p>
            BITS Predict uses Robin Hanson&apos;s{" "}
            <strong className="text-foreground">Logarithmic Market Scoring Rule (LMSR)</strong> to
            price all outcomes automatically.
          </p>
          <div className="border-2 border-cyan bg-black p-3 text-[11px] text-cyan">
            p_i = e^(q_i / b) / ∑ (e^(q_j / b))
          </div>
          <p>This guarantees:</p>
          <ul className="list-disc space-y-1 pl-5">
            <li>
              <strong className="text-foreground">Instant Execution:</strong> You never have to
              wait for another student to take the opposite side of your trade. The automated
              market maker fills every order immediately.
            </li>
            <li>
              <strong className="text-foreground">Coupled Multi-Candidate Odds:</strong> Buying
              shares of one candidate raises their price while automatically lowering the prices
              of other candidates so probabilities stay consistent.
            </li>
            <li>
              <strong className="text-foreground">Bounded Price Impact:</strong> Large trades move
              prices smoothly according to the market liquidity parameter (
              <span className="text-foreground">b</span>).
            </li>
          </ul>
          <a
            href="https://mason.gmu.edu/~rhanson/mktscore.pdf"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-between gap-3 border-2 border-violet bg-black p-3 text-[11px] transition-colors hover:bg-violet/10"
          >
            <span>
              <strong className="text-violet">Go deeper:</strong>{" "}
              <span className="text-steel">
                read Hanson&apos;s original paper, &ldquo;Logarithmic Market Scoring Rules for
                Modular Combinatorial Information Aggregation&rdquo; — the source for everything
                above.
              </span>
            </span>
            <span className="shrink-0 font-bold text-violet">↗</span>
          </a>
        </div>
      </section>

      {/* How to Trade Step-by-Step */}
      <section className="space-y-3">
        <h2 className="text-base font-bold uppercase tracking-tight text-foreground">
          3. How to Place a Trade
        </h2>
        <div className="space-y-2.5 font-mono text-xs text-steel">
          {[
            {
              title: "Select a Market:",
              body: "Browse SU Elections, Bhawan H-Reps, or Day Scholar races from the dashboard.",
            },
            {
              title: "Choose Candidate & Mode:",
              body: "Click the candidate you believe will win (or sell existing shares if you want to take profits early).",
            },
            {
              title: "Enter Points:",
              body: "Type an amount or use quick preset chips (+50, +100, +250, MAX). The quote preview displays your expected shares and potential payout.",
            },
            {
              title: "Confirm Order:",
              body: "Click Buy to execute. Your position and cash balance update instantly.",
            },
          ].map((step, i) => (
            <div key={step.title} className="flex items-start gap-3 border-2 border-white/30 bg-black p-3">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center bg-acid text-[10px] font-bold text-black">
                {i + 1}
              </span>
              <div>
                <strong className="text-foreground">{step.title}</strong> {step.body}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Market Resolution & Rules */}
      <section className="space-y-3">
        <h2 className="text-base font-bold uppercase tracking-tight text-foreground">
          4. Resolution &amp; Settlement
        </h2>
        <div className="space-y-3 font-mono text-xs leading-relaxed text-steel">
          <p>
            Markets close when election voting ends. Once the Election Commission (EC) officially
            declares the vote counts and winner notifications, market administrators settle the market.
          </p>
          <ul className="list-disc space-y-1 pl-5">
            <li>
              Winning outcome shares automatically pay out{" "}
              <strong className="text-acid">1 pt per share</strong> into your account balance.
            </li>
            <li>
              If NOTA (None of the Above) receives the plurality, the market resolves to the
              &apos;None of the Above&apos; outcome.
            </li>
          </ul>
        </div>
      </section>

      {/* CTA Bottom Banner */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-2 border-white bg-white/5 p-5 shadow-brutal">
        <div className="flex items-center gap-3">
          <Logo size={32} className="shrink-0 text-acid" />
          <div>
            <h3 className="text-sm font-bold uppercase text-foreground">
              Ready to test your election foresight?
            </h3>
            <p className="mt-0.5 font-mono text-xs text-steel">
              Explore live odds for President, General Secretary, and all 13 Bhawans.
            </p>
          </div>
        </div>
        <Link
          href="/"
          className="border-2 border-acid bg-acid px-4 py-2 font-mono text-xs font-bold uppercase text-black shadow-brutal-acid transition-transform hover:-translate-x-0.5 hover:-translate-y-0.5"
        >
          View Election Markets →
        </Link>
      </div>
    </main>
  );
}
