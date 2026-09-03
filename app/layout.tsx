import type { Metadata } from "next";
import { Suspense } from "react";
import { Space_Grotesk, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import Nav from "@/components/Nav";
import Footer from "@/components/Footer";
import SplashScreen from "@/components/SplashScreen";
import TickerTape from "@/components/TickerTape";
import { OnboardingUsernameModal } from "@/components/OnboardingUsernameModal";
import { createClient } from "@/lib/supabase/server";
import { getSnapshotForSSR } from "@/lib/snapshot";
import type { Profile } from "@/lib/types";

const displayFont = Space_Grotesk({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["500", "700"],
});

const monoFont = JetBrains_Mono({
  variable: "--font-mono-label",
  subsets: ["latin"],
  weight: ["400", "700"],
});

export const metadata: Metadata = {
  title: "BITS Predict",
  description: "Play-money prediction market for BITS Pilani Students' Union elections.",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let profile: Profile | null = null;
  if (user) {
    const { data } = await supabase.from("profiles").select("*").eq("id", user.id).single();
    profile = data as Profile | null;
  }

  // Nav/TickerTape are both hidden for signed-out visitors — the gate page
  // (and /learn, the other public route) is meant to be a minimal, focused
  // read of what this is, not the full app chrome. Skipping the snapshot
  // fetch too when there's no TickerTape to feed it avoids the round trip
  // entirely for that case, not just hiding its result.
  const initialSnapshot = user ? await getSnapshotForSSR() : null;

  return (
    <html lang="en" className={`${displayFont.variable} ${monoFont.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-background text-foreground">
        <SplashScreen />
        {user && (
          <>
            <TickerTape initialSnapshot={initialSnapshot ?? undefined} />
            <Nav profile={profile} />
          </>
        )}
        <Suspense fallback={null}>
          <OnboardingUsernameModal profile={profile} />
        </Suspense>
        <div className="flex-1">{children}</div>
        <Footer />
      </body>
    </html>
  );
}
