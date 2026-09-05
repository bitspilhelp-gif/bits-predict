import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in environment.");
  console.error("Run with: npx tsx --env-file=.env.local scripts/exclude-leaderboard-emails.ts <email1> <email2> ...");
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false },
});

export async function excludeEmails(emails: string[]) {
  const cleanEmails = emails.map((e) => e.trim().toLowerCase()).filter(Boolean);
  if (cleanEmails.length === 0) {
    console.log("No valid emails provided.");
    return;
  }

  const { data, error } = await supabase
    .from("profiles")
    .update({ excluded_from_leaderboard: true })
    .in("email", cleanEmails)
    .select("email, display_name");

  if (error) {
    console.error("Error excluding emails:", error.message);
    return;
  }

  console.log(`Successfully excluded ${data?.length ?? 0} user(s) from leaderboard:`);
  data?.forEach((u) => console.log(` - ${u.email} (@${u.display_name})`));

  // Trigger snapshot refresh
  try {
    const res = await fetch(`${SUPABASE_URL}/functions/v1/publish-snapshot`, { method: "POST" });
    if (res.ok) console.log("Snapshot refresh triggered successfully.");
  } catch {
    console.log("Snapshot refresh failed or skipped (will refresh on next trade or cron).");
  }
}

// CLI execution
if (process.argv[1]?.endsWith("exclude-leaderboard-emails.ts")) {
  const emails = process.argv.slice(2);
  if (emails.length === 0) {
    console.log("Usage: npx tsx --env-file=.env.local scripts/exclude-leaderboard-emails.ts <email1> <email2> ...");
  } else {
    excludeEmails(emails);
  }
}
