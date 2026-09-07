import type { Metadata } from "next";
import { Space_Grotesk, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import Nav from "@/components/Nav";
import SplashScreen from "@/components/SplashScreen";
import TickerTape from "@/components/TickerTape";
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
  title: "BITS Predict · Final Results & Leaderboard",
  description: "Official results, trader leaderboard, and concluded prediction markets for BITS Pilani Students' Union elections.",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let profile: Profile | null = null;
  if (user) {
    const { data } = await supabase.from("profiles").select("*").eq("id", user.id).single();
    profile = data as Profile | null;
  }

  const initialSnapshot = await getSnapshotForSSR();

  return (
    <html lang="en" className={`${displayFont.variable} ${monoFont.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-background text-foreground">
        <SplashScreen />
        <TickerTape initialSnapshot={initialSnapshot ?? undefined} />
        <Nav profile={profile} />
        <div className="flex-1">{children}</div>
      </body>
    </html>
  );
}

