// Sourced from logos/*.svg — three variants of the same "twin shard" mark.
// `stroke="currentColor"` (not the original hardcoded #FFFFFF) so each is
// tintable via a text-color className, e.g. `<Logo className="text-acid" />`.

type LogoProps = {
  size?: number;
  className?: string;
};

export function Logo({ size = 24, className = "" }: LogoProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={4}
      strokeLinejoin="round"
      className={className}
    >
      <path d="M12 42 L24 14 L34 14 L22 42 Z" />
      <path d="M30 50 L42 22 L52 22 L40 50 Z" />
    </svg>
  );
}

// Draw-on entrance: strokes trace in, then rise into place. Both animations
// are `forwards` (not `infinite`) — plays once and holds. Lives in Nav.tsx,
// which is part of the root layout and so only mounts once per full page
// load, not per client-side navigation — a "startup" animation with no
// splash screen or extra engineering required.
export function LogoDraw({ size = 24, className = "" }: LogoProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={4}
      strokeLinejoin="round"
      className={className}
    >
      <style>{`
        .bp-draw-a, .bp-draw-b {
          transform-box: view-box;
          stroke-dasharray: 100;
          stroke-dashoffset: 100;
        }
        .bp-draw-a { animation: bp-draw 1s cubic-bezier(.22,1,.36,1) .1s forwards, bp-rise 1.2s cubic-bezier(.22,1,.36,1) .1s forwards; }
        .bp-draw-b { animation: bp-draw 1s cubic-bezier(.22,1,.36,1) .3s forwards, bp-rise 1.2s cubic-bezier(.22,1,.36,1) .3s forwards; }
        @keyframes bp-draw { to { stroke-dashoffset: 0; } }
        @keyframes bp-rise { from { transform: translateY(12px); } to { transform: translateY(0); } }
        @media (prefers-reduced-motion: reduce) {
          .bp-draw-a, .bp-draw-b { animation: none; stroke-dashoffset: 0; }
        }
      `}</style>
      <path className="bp-draw-a" pathLength={100} d="M17 42 L12 42 L24 14 L34 14 L22 42 Z" />
      <path className="bp-draw-b" pathLength={100} d="M35 50 L30 50 L42 22 L52 22 L40 50 Z" />
    </svg>
  );
}

// Loading indicator: the two shards breathe out of phase, infinitely. Used
// in place of generic gray skeleton blocks wherever the app is waiting on
// data (see LoadingLogo below for the common centered-with-caption case).
export function LogoPulse({ size = 24, className = "" }: LogoProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={4}
      strokeLinejoin="round"
      className={className}
    >
      <style>{`
        .bp-pulse-a { animation: bp-fade 1.4s ease-in-out infinite alternate; }
        .bp-pulse-b { animation: bp-fade 1.4s ease-in-out .7s infinite alternate; }
        @keyframes bp-fade { from { opacity: 1; } to { opacity: .22; } }
        @media (prefers-reduced-motion: reduce) { .bp-pulse-a, .bp-pulse-b { animation: none; opacity: 1; } }
      `}</style>
      <path className="bp-pulse-a" d="M12 42 L24 14 L34 14 L22 42 Z" />
      <path className="bp-pulse-b" d="M30 50 L42 22 L52 22 L40 50 Z" />
    </svg>
  );
}

// Shared "this section is loading" placeholder: centered pulsing mark plus
// an optional caption. Drop-in replacement for the old plain gray
// `animate-pulse` rectangles.
export function LoadingLogo({ label, className = "" }: { label?: string; className?: string }) {
  return (
    <div className={`flex flex-col items-center justify-center gap-2 text-steel ${className}`}>
      <LogoPulse size={32} className="text-acid" />
      {label && <p className="font-mono text-[11px] uppercase tracking-wider">{label}</p>}
    </div>
  );
}
