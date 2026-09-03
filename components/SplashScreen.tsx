"use client";

import { useEffect, useState } from "react";
import { LogoDraw } from "@/components/Logo";

// LogoDraw's own draw-in + rise animation finishes around 1.5s (see its
// definition in Logo.tsx: the second path starts at .3s and runs 1.2s).
// Hold briefly after it settles, then fade the overlay out.
const FADE_START_MS = 1500;
const FADE_DURATION_MS = 400;

// Big-logo-on-black splash, once per full page load — lives in the root
// layout (like Nav) so it mounts on a hard refresh or first visit but
// never replays on client-side navigation between pages. The real page
// underneath renders normally the whole time; this is purely a fixed
// overlay that fades away, not something blocking data/content.
export default function SplashScreen() {
  // Defaults to visible: the reduced-motion check below needs `window`, so
  // it can only run client-side in an effect — starting visible (matching
  // what SSR/first paint has to assume anyway) and immediately hiding it
  // for reduced-motion users avoids a hydration mismatch.
  const [visible, setVisible] = useState(true);
  const [fading, setFading] = useState(false);

  useEffect(() => {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduceMotion) {
      const skipTimer = setTimeout(() => setVisible(false), 0);
      return () => clearTimeout(skipTimer);
    }

    const fadeTimer = setTimeout(() => setFading(true), FADE_START_MS);
    const removeTimer = setTimeout(() => setVisible(false), FADE_START_MS + FADE_DURATION_MS);
    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(removeTimer);
    };
  }, []);

  if (!visible) return null;

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center gap-3 bg-black transition-opacity ease-out"
      style={{ opacity: fading ? 0 : 1, transitionDuration: `${FADE_DURATION_MS}ms` }}
    >
      <LogoDraw size={96} className="text-acid" />
      <span className="font-mono text-sm uppercase tracking-[0.3em] text-foreground">
        <b className="font-bold">BITS</b> <span className="font-medium">PREDICT</span>
      </span>
    </div>
  );
}
