"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signInWithGoogle, signOut } from "@/app/auth/actions";
import { LogoDraw } from "@/components/Logo";
import type { Profile } from "@/lib/types";
import { formatPoints } from "@/lib/format";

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
    { href: "/", label: "Markets" },
    { href: "/learn", label: "Learn" },
    ...(profile ? [{ href: "/portfolio", label: "Portfolio" }] : []),
    { href: "/leaderboard", label: "Leaderboard" },
    { href: "/rules", label: "Rules" },
    ...(profile?.is_admin ? [{ href: "/admin", label: "Admin" }] : []),
  ];

  const authControl = profile ? (
    <div className="flex items-center gap-2">
      <Link
        href="/portfolio"
        onClick={() => setIsMenuOpen(false)}
        className="flex items-center gap-2 border-2 border-white bg-black px-2.5 py-1 font-mono text-xs font-bold text-foreground transition-colors hover:bg-white hover:text-black"
      >
        <span>@{profile.display_name}</span>
        <span className="h-3 w-px bg-steel" />
        <span className="tabular-nums text-acid">{formatPoints(profile.balance)} PTS</span>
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
    <form action={signInWithGoogle}>
      <button
        type="submit"
        className="border-2 border-acid bg-acid px-3 py-1.5 font-mono text-xs font-bold uppercase text-black shadow-brutal-acid transition-transform hover:-translate-x-0.5 hover:-translate-y-0.5"
      >
        Sign in with Google
      </button>
    </form>
  );

  return (
    <header className="sticky top-0 z-40 border-b-2 border-white bg-black">
      <nav className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3 text-sm">
        <div className="flex items-center gap-6">
          <Link href="/" className="flex items-center gap-2 uppercase tracking-tight text-foreground">
            <LogoDraw size={22} className="text-acid" />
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
