import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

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
      return NextResponse.redirect(`${origin}${next}`);
    }
  }

  return NextResponse.redirect(
    `${origin}/?error=${encodeURIComponent("Sign in with your campus Google account.")}`
  );
}
