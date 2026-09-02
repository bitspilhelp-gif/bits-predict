// Radioactive-accent palette for outcome lines/dots/bars — high-saturation
// colors chosen to read clearly against pure black (see app/globals.css).
export const CANDIDATE_COLORS = [
  "#ccff00", // Acid lime
  "#00e5ff", // Cyan
  "#8b5cf6", // Electric purple
  "#ff3366", // Crimson
  "#ff9500", // Neon orange
  "#39ff14", // Radioactive green
  "#ff00e5", // Magenta
  "#ffffff", // White (overflow fallback)
];

export function getOutcomeColor(index: number): string {
  return CANDIDATE_COLORS[index % CANDIDATE_COLORS.length];
}
