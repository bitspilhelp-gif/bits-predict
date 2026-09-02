import HomeClient from "@/components/HomeClient";
import { SignInGate } from "@/components/SignInGate";
import { getSnapshotForSSR } from "@/lib/snapshot";
import { createClient } from "@/lib/supabase/server";

export default async function Home() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // "/" doubles as the site-wide sign-in landing: middleware.ts redirects
  // every gated, unauthenticated route here rather than to a separate
  // /login page.
  if (!user) {
    return <SignInGate />;
  }

  const initialSnapshot = await getSnapshotForSSR();
  return <HomeClient initialSnapshot={initialSnapshot ?? undefined} />;
}
