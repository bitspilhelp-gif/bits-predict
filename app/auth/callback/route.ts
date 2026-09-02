import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

// Exchanges the OAuth code for a session and redirects home. If the
// Before-User-Created hook rejected the signup (non-campus email), the
// exchange itself fails here — send them home with an error flag rather
// than a bare 500.
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next") ?? "/";

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      let target = next;
      if (user) {
        try {
          const admin = createAdminClient();
          const { data: profile } = await admin
            .from("profiles")
            .select("id, balance, display_name, created_at")
            .eq("id", user.id)
            .single();

          if (profile) {
            // Guarantee starting grant is 10,000 pts (defense against older 1,000 DB trigger)
            if (Number(profile.balance) <= 1000) {
              await admin.from("profiles").update({ balance: 10000 }).eq("id", user.id);
            }

            // If user has a default generated handle or registered recently, prompt username edit immediately
            const isRecentSignup =
              new Date().getTime() - new Date(profile.created_at).getTime() < 10 * 60 * 1000;
            const isDefaultHandle = profile.display_name.startsWith("trader_");

            if (isRecentSignup || isDefaultHandle) {
              target = "/?onboarding=1";
            }
          }
        } catch (e) {
          console.warn("Profile check note in auth callback:", e);
        }
      }

      return NextResponse.redirect(`${origin}${target}`);
    }
  }

  return NextResponse.redirect(
    `${origin}/?error=${encodeURIComponent("Sign in with your campus Google account.")}`
  );
}
