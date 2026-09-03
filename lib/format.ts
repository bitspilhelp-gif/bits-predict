export function formatPoints(n: number): string {
  return n.toLocaleString("en-IN", { maximumFractionDigits: 2, minimumFractionDigits: 0 });
}

export function formatPrice(p: number): string {
  return `${Math.round(p * 100)}%`;
}

export function formatShares(n: number): string {
  return n.toLocaleString("en-IN", { maximumFractionDigits: 2, minimumFractionDigits: 0 });
}

/** Live `M:SS` countdown — for short-lived (minutes, not days) windows like a round market. */
export function formatCountdown(closesAt: string): string {
  const ms = Math.max(0, new Date(closesAt).getTime() - Date.now());
  const sec = Math.ceil(ms / 1000);
  return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;
}

/** Absolute clock time in IST, explicit about the timezone rather than
 * relying on the viewer's browser defaulting to it correctly. */
export function formatTimeIST(iso: string): string {
  const time = new Date(iso).toLocaleTimeString("en-IN", {
    timeZone: "Asia/Kolkata",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  });
  return `${time} IST`;
}

export function timeUntil(iso: string): string {
  const ms = new Date(iso).getTime() - Date.now();
  if (ms <= 0) return "closed";
  const mins = Math.floor(ms / 60000);
  if (mins < 60) return `${mins}m left`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h left`;
  const days = Math.floor(hours / 24);
  return `${days}d left`;
}
