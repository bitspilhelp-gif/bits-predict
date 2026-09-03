import LearnContent from "@/components/LearnContent";
import { SignInButton } from "@/components/SignInButton";

// Full-page gate shown to anonymous visitors on every route except /rules
// and /learn (see proxy.ts). Keeps the same URL the visitor requested
// rather than redirecting to a separate /login route. Leads with the same
// "how this works" content /learn has (Nav's own sign-in button already
// covers the top-right corner) so a first-time visitor understands the
// product before being asked to sign in, then closes with the sign-in CTA
// instead of /learn's "view markets" one — there's nothing to view yet.
export function SignInGate() {
  return (
    <main className="mx-auto max-w-3xl space-y-10 p-4 py-10">
      <LearnContent />

      <div className="flex flex-col items-center gap-3 border-2 border-acid bg-acid/5 p-6 text-center shadow-brutal-acid">
        <p className="font-mono text-sm text-foreground">Ready to test your election foresight?</p>
        <p className="max-w-sm font-mono text-xs leading-relaxed text-steel">
          Sign in with your{" "}
          <code className="border border-white/20 bg-white/5 px-1 py-0.5 text-foreground">
            @pilani.bits-pilani.ac.in
          </code>{" "}
          Google account to view and trade on markets.
        </p>
        <SignInButton variant="hero" label="Sign In With Campus Google" />
      </div>
    </main>
  );
}
