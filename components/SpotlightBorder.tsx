"use client";

import { useRef, type CSSProperties, type PointerEvent, type ReactNode } from "react";

type Props = {
  children: ReactNode;
  /** Glow color — one of the theme accents. Defaults to acid lime. */
  color?: string;
  className?: string;
};

// Cursor-tracking "spotlight" card border (ARCHITECTURE-neutral: pure CSS,
// zero network cost). Writes the pointer position straight to the DOM via
// `style.setProperty` instead of React state, so moving the mouse never
// re-renders this component or its children — see the `.spotlight` rule
// in app/globals.css for the actual glow.
export default function SpotlightBorder({ children, color, className = "" }: Props) {
  const ref = useRef<HTMLDivElement>(null);

  function handlePointerMove(e: PointerEvent<HTMLDivElement>) {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty("--spot-x", `${e.clientX - rect.left}px`);
    el.style.setProperty("--spot-y", `${e.clientY - rect.top}px`);
  }

  return (
    <div
      ref={ref}
      onPointerMove={handlePointerMove}
      className={`spotlight ${className}`}
      style={color ? ({ "--spot-color": color } as CSSProperties) : undefined}
    >
      {children}
    </div>
  );
}
