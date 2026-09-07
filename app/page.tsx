import HomeClient from "@/components/HomeClient";
import { getSnapshotForSSR } from "@/lib/snapshot";

export default async function Home() {
  const initialSnapshot = await getSnapshotForSSR();
  return <HomeClient initialSnapshot={initialSnapshot ?? undefined} />;
}

