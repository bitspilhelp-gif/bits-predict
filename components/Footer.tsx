import Link from "next/link";
import { Logo } from "@/components/Logo";

export default function Footer() {
  return (
    <footer className="border-t-2 border-white/20 bg-black">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-4 py-5">
        <div className="flex items-center gap-2 font-mono text-xs text-steel">
          <Logo size={18} className="shrink-0 text-acid" />
          <span>
            <strong className="text-foreground">BITS Predict</strong> — play-money odds, not real
            currency.
          </span>
        </div>

        <nav className="flex flex-wrap items-center gap-4 font-mono text-xs font-bold uppercase tracking-wider text-steel">
          <Link href="/learn" className="hover:text-acid">
            Learn
          </Link>
          <Link href="/leaderboard" className="hover:text-acid">
            Leaderboard
          </Link>
          <Link href="/announcements" className="hover:text-acid">
            Announcements
          </Link>
        </nav>
      </div>
    </footer>
  );
}
