import LeaderboardClient from "@/components/LeaderboardClient";
import { getSnapshotForSSR } from "@/lib/snapshot";

export default async function LeaderboardPage() {
  const initialSnapshot = await getSnapshotForSSR();
  return <LeaderboardClient initialSnapshot={initialSnapshot ?? undefined} />;
}
