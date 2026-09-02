import { Logo } from "@/components/Logo";
import { SignInButton } from "@/components/SignInButton";

// Full-page gate shown to anonymous visitors on every route except /rules
// and /learn (see middleware.ts). Keeps the same URL the visitor requested
// rather than redirecting to a separate /login route.
export function SignInGate() {
  return (
    <main className="mx-auto flex min-h-[70vh] max-w-md flex-col items-center justify-center gap-6 p-4 text-center">
      <Logo size={56} className="text-acid" />
      <div>
        <h1 className="text-2xl font-bold uppercase tracking-tight text-foreground">
          Sign in to continue
        </h1>
        <p className="mt-2 font-mono text-xs leading-relaxed text-steel">
          BITS Predict is open to holders of a{" "}
          <code className="border border-white/20 bg-white/5 px-1 py-0.5 text-foreground">
            @pilani.bits-pilani.ac.in
          </code>{" "}
          Google account. Sign in to view and trade on markets.
        </p>
      </div>
      <SignInButton variant="hero" label="Sign In With Campus Google" />
    </main>
  );
}
