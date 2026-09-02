"use client";

import { useEffect, useState, useTransition } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { updateUsernameAction } from "@/app/portfolio/actions";
import type { Profile } from "@/lib/types";

export function OnboardingUsernameModal({ profile }: { profile: Profile | null }) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [username, setUsername] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    if (!profile) {
      setIsOpen(false);
      return;
    }

    const hasOnboardingParam =
      searchParams.get("onboarding") === "1" ||
      searchParams.get("welcome") === "1" ||
      searchParams.get("edit_username") === "1";

    const isDefaultHandle =
      profile.display_name.startsWith("trader_") ||
      profile.display_name === profile.bits_id;

    const isDismissed =
      typeof window !== "undefined" &&
      localStorage.getItem(`dismissed_username_onboarding_${profile.id}`);

    if (hasOnboardingParam || (isDefaultHandle && !isDismissed)) {
      setIsOpen(true);
      // Clean up URL parameter quietly without page reload
      if (hasOnboardingParam) {
        const nextUrl = window.location.pathname;
        window.history.replaceState({}, "", nextUrl);
      }
    }
  }, [profile, searchParams]);

  if (!isOpen || !profile) return null;

  const handleDismiss = () => {
    if (typeof window !== "undefined") {
      localStorage.setItem(`dismissed_username_onboarding_${profile.id}`, "true");
    }
    setIsOpen(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const clean = username.trim();
    if (!clean) {
      setError("Please enter a username.");
      return;
    }
    if (clean.length < 3 || clean.length > 20) {
      setError("Username must be between 3 and 20 characters.");
      return;
    }
    if (!/^[a-zA-Z0-9_]+$/.test(clean)) {
      setError("Only letters, numbers, and underscores are allowed.");
      return;
    }

    startTransition(async () => {
      const formData = new FormData();
      formData.set("username", clean);
      const res = await updateUsernameAction(null, formData);
      if (res.ok) {
        setSuccess(`Handle claimed! Welcome, @${res.username}`);
        if (typeof window !== "undefined") {
          localStorage.setItem(`dismissed_username_onboarding_${profile.id}`, "true");
        }
        setTimeout(() => {
          setIsOpen(false);
          router.refresh();
        }, 900);
      } else {
        setError(res.error);
      }
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-md border-2 border-white bg-black p-6 shadow-brutal-lg">
        {/* Header Badge */}
        <div className="flex items-center justify-between border-b-2 border-white/20 pb-3">
          <span className="inline-flex items-center gap-1.5 border border-acid bg-acid/10 px-2 py-0.5 font-mono text-[11px] font-bold uppercase tracking-wider text-acid">
            <span className="h-1.5 w-1.5 rounded-full bg-acid animate-ping" />
            10,000 PTS Starting Wallet
          </span>
          <button
            type="button"
            onClick={handleDismiss}
            className="font-mono text-xs text-steel hover:text-white"
            aria-label="Close"
          >
            ✕
          </button>
        </div>

        {/* Content */}
        <div className="mt-4 space-y-3">
          <h2 className="text-xl font-bold uppercase tracking-tight text-foreground">
            Set Your Trader Handle
          </h2>
          <p className="font-mono text-xs leading-relaxed text-steel">
            Welcome to BITS Predict! To ensure complete privacy, your real name and campus email
            (<span className="text-foreground">@pilani.bits-pilani.ac.in</span>) are never shown on leaderboards or public trade tapes.
          </p>

          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            <div>
              <label className="block font-mono text-[10px] font-bold uppercase tracking-wider text-steel mb-1">
                Public Username
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3 font-mono text-sm text-steel">
                  @
                </span>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => {
                    setUsername(e.target.value);
                    setError(null);
                  }}
                  placeholder="e.g. pilani_bull"
                  maxLength={20}
                  autoFocus
                  disabled={isPending || !!success}
                  className="w-full border-2 border-white bg-black py-2.5 pl-8 pr-3 font-mono text-sm text-foreground placeholder-steel focus:border-acid focus:outline-none disabled:opacity-50"
                />
              </div>
              <p className="mt-1 font-mono text-[10px] text-steel">
                3–20 characters. Letters, numbers, and underscores only.
              </p>
            </div>

            {error && (
              <div className="border border-crimson/50 bg-crimson/10 p-2 font-mono text-xs text-crimson">
                {error}
              </div>
            )}

            {success && (
              <div className="border border-acid/50 bg-acid/10 p-2 font-mono text-xs text-acid">
                ✓ {success}
              </div>
            )}

            <div className="flex flex-col gap-2 pt-2 sm:flex-row sm:items-center">
              <button
                type="submit"
                disabled={isPending || !!success || !username.trim()}
                className="flex-1 border-2 border-acid bg-acid py-2.5 font-mono text-xs font-bold uppercase text-black shadow-brutal-acid transition-transform hover:-translate-x-0.5 hover:-translate-y-0.5 disabled:opacity-50 disabled:hover:translate-x-0 disabled:hover:translate-y-0"
              >
                {isPending ? "Claiming handle…" : "Save Trader Handle"}
              </button>
              <button
                type="button"
                onClick={handleDismiss}
                disabled={isPending || !!success}
                className="border border-white/30 px-3 py-2.5 font-mono text-xs text-steel hover:text-white"
              >
                Keep @{profile.display_name}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
