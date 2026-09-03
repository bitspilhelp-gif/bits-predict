"use client";

import { useEffect, useState } from "react";
import { formatCountdown } from "@/lib/format";

/**
 * Self-ticking M:SS countdown — isolated in its own component so the 1s
 * interval only re-renders this small span, not whatever page embeds it.
 */
export default function LiveCountdown({ closesAt, className }: { closesAt: string; className?: string }) {
  const [, forceTick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => forceTick((n) => n + 1), 1000);
    return () => clearInterval(id);
  }, []);

  return <span className={className}>{formatCountdown(closesAt)}</span>;
}
