import Link from "next/link";
import { Logo } from "@/components/Logo";

export default function NotFound() {
  return (
    <main className="flex min-h-[70vh] flex-col items-center justify-center gap-6 p-4 text-center">
      <Logo size={64} className="text-acid" />
      <div>
        <h1 className="text-6xl font-bold tracking-tight text-foreground">404</h1>
        <p className="mt-2 font-mono text-xs uppercase tracking-wider text-steel">
          This market doesn&apos;t exist — or it never opened.
        </p>
      </div>
      <Link
        href="/"
        className="border-2 border-acid bg-acid px-4 py-2 font-mono text-xs font-bold uppercase text-black shadow-brutal-acid transition-transform hover:-translate-x-0.5 hover:-translate-y-0.5"
      >
        Back to Markets
      </Link>
    </main>
  );
}
