import { Logo } from "@/components/Logo";

export default function Footer() {
  return (
    <footer className="border-t-2 border-white/20 bg-black">
      <div className="mx-auto flex max-w-5xl items-center justify-center gap-2 px-4 py-6 font-mono text-xs text-steel">
        <Logo size={18} className="shrink-0 text-acid" />
        <span>© BITS Predict 2026</span>
      </div>
    </footer>
  );
}
