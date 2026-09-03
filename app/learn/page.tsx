import Link from "next/link";
import LearnContent from "@/components/LearnContent";

export const metadata = {
  title: "How It Works · BITS Predict",
  description: "How BITS Predict works, how odds are calculated using LMSR, how to trade, and the full ruleset.",
};

export default function LearnPage() {
  return (
    <main className="mx-auto max-w-3xl space-y-10 p-4 py-10">
      <LearnContent />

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
