"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import useSWR from "swr";
import { signInWithGoogle, signOut } from "@/app/auth/actions";
import { SignInButton } from "@/components/SignInButton";
import { Logo } from "@/components/Logo";
import { createClient } from "@/lib/supabase/client";
import type { Profile } from "@/lib/types";
import { formatPoints } from "@/lib/format";

const supabase = createClient();

// Shared key: TradePanel mutates this same SWR key on every trade so the
// nav balance updates instantly, not just on its own poll tick.
export const BALANCE_SWR_KEY = (userId: string) => ["profile-balance", userId] as const;

// Active tab = cyan, everything else = grey — no per-link special-casing
// (this used to hardcode "How it Works" cyan and "Admin" violet regardless
// of which page you were actually on).
function NavLink({
  href,
  label,
  mobile,
  onNavigate,
}: {
  href: string;
  label: string;
  mobile?: boolean;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const isActive = pathname === href;
  return (
    <Link
      href={href}
      onClick={onNavigate}
      className={
        mobile
          ? `block border-b-2 border-white/10 px-4 py-3 font-mono text-sm font-bold uppercase tracking-wider ${
              isActive ? "bg-cyan/10 text-cyan" : "text-steel"
            }`
          : `px-2.5 py-1 font-mono text-xs font-bold uppercase tracking-wider transition-colors ${
              isActive ? "text-cyan" : "text-steel hover:text-foreground"
            }`
      }
    >
      {label}
    </Link>
  );
}

export default function Nav({ profile }: { profile: Profile | null }) {
  const pathname = usePathname();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  // "Adjust state while rendering" (React docs) rather than an effect: a
  // client-side navigation should always close the mobile menu, or it'd
  // stay open covering the page you just tapped through to. Same pattern
  // as TickerTape.tsx / MarketDetail.tsx's `lastSnapshotAt`.
  const [lastPathname, setLastPathname] = useState(pathname);
  if (pathname !== lastPathname) {
    setLastPathname(pathname);
    setIsMenuOpen(false);
  }

  const links = [
    { href: "/", label: "Overview" },
    { href: "/leaderboard", label: "Leaderboard" },
    { href: "/announcements", label: "Announcements" },
    { href: "/learn", label: "How It Worked" },
    ...(profile ? [{ href: "/portfolio", label: "Portfolio" }] : []),
    ...(profile?.is_admin ? [{ href: "/admin", label: "Admin" }] : []),
  ];

  // Polls every 5s (same cadence as PriceChart) and picks up TradePanel's
  // instant mutate() on trade — so this no longer needs a page refresh to
  // reflect a trade or a balance change from another tab/session.
  const { data: liveBalance } = useSWR(
    profile ? BALANCE_SWR_KEY(profile.id) : null,
    async () => {
      const { data, error } = await supabase.from("profiles").select("balance").eq("id", profile!.id).single();
      if (error) throw error;
      return Number(data.balance);
    },
    { fallbackData: profile?.balance, refreshInterval: 5000 }
  );
  const balance = liveBalance ?? profile?.balance ?? 0;

  const authControl = profile ? (
    <div className="flex items-center gap-2">
      <Link
        href="/portfolio"
        onClick={() => setIsMenuOpen(false)}
        className="flex items-center gap-2 border-2 border-white bg-black px-2.5 py-1 font-mono text-xs font-bold text-foreground transition-colors hover:bg-white hover:text-black"
      >
        <span>@{profile.display_name}</span>
        <span className="h-3 w-px bg-steel" />
        <span className="tabular-nums text-acid">{formatPoints(balance)} PTS</span>
      </Link>
      <form action={signOut}>
        <button
          type="submit"
          className="border-2 border-white px-2.5 py-1 font-mono text-xs font-bold uppercase text-steel transition-colors hover:bg-crimson hover:text-black"
        >
          Sign out
        </button>
      </form>
    </div>
  ) : (
    <div className="flex items-center gap-1.5 border border-acid/50 bg-acid/10 px-2.5 py-1 font-mono text-[11px] font-bold uppercase tracking-wider text-acid">
      <span className="h-1.5 w-1.5 bg-acid animate-pulse" />
      <span>Concluded</span>
    </div>
  );


  return (
    <header className="sticky top-0 z-40 border-b-2 border-white bg-black">
      <nav className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3 text-sm">
        <div className="flex items-center gap-6">
          <Link href="/" className="flex items-center gap-2 uppercase tracking-tight text-foreground">
            <Logo size={22} className="text-acid" />
            <span>
              <b className="font-bold">BITS</b> <span className="font-medium">PREDICT</span>
            </span>
          </Link>
          <div className="hidden items-center gap-1 sm:flex">
            {links.map((link) => (
              <NavLink key={link.href} {...link} />
            ))}
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden sm:block">{authControl}</div>

          {/* Hamburger — only ever shown below the `sm` breakpoint, where
              the link list and auth controls above are hidden entirely. */}
          <button
            type="button"
            onClick={() => setIsMenuOpen((v) => !v)}
            aria-label={isMenuOpen ? "Close menu" : "Open menu"}
            aria-expanded={isMenuOpen}
            className="flex h-8 w-8 items-center justify-center border-2 border-white text-foreground sm:hidden"
          >
            <span className="font-mono text-sm font-bold">{isMenuOpen ? "✕" : "☰"}</span>
          </button>
        </div>
      </nav>

      {/* Mobile menu panel */}
      {isMenuOpen && (
        <div className="border-t-2 border-white bg-black sm:hidden">
          {links.map((link) => (
            <NavLink key={link.href} {...link} mobile onNavigate={() => setIsMenuOpen(false)} />
          ))}
          <div className="p-4">{authControl}</div>
        </div>
      )}
    </header>
  );
}
