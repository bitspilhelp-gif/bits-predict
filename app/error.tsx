"use client";

import Link from "next/link";
import { LogoPulse } from "@/components/Logo";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="flex min-h-[70vh] flex-col items-center justify-center gap-6 p-4 text-center">
      <LogoPulse size={64} className="text-crimson" />
      <div>
        <h1 className="text-2xl font-bold uppercase tracking-tight text-foreground">Something Broke</h1>
        <p className="mt-2 font-mono text-xs uppercase tracking-wider text-steel">
          The page hit an error instead of loading. It&apos;s not you.
        </p>
        {error.message && (
          <p className="mt-3 max-w-md font-mono text-[11px] text-steel/70">{error.message}</p>
        )}
      </div>
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={reset}
          className="border-2 border-acid bg-acid px-4 py-2 font-mono text-xs font-bold uppercase text-black shadow-brutal-acid transition-transform hover:-translate-x-0.5 hover:-translate-y-0.5"
        >
          Try Again
        </button>
        <Link
          href="/"
          className="border-2 border-white px-4 py-2 font-mono text-xs font-bold uppercase text-foreground transition-colors hover:bg-white hover:text-black"
        >
          Back to Markets
        </Link>
      </div>
    </main>
  );
}
