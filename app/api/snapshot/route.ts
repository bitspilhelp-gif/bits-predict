import { NextResponse } from "next/server";
import { getSnapshotFromDb } from "@/lib/snapshot";

// Stage-1 price feed / Stage-2 fallback (ARCHITECTURE.md §2). Cache-Control
// is what keeps this cheap on Vercel's free tier for any request that
// reaches it — the client's primary path is the Storage CDN object once
// NEXT_PUBLIC_SNAPSHOT_URL is set; this route only runs when that's absent
// or unreachable.
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const snapshot = await getSnapshotFromDb();
    return NextResponse.json(snapshot, {
      headers: { "Cache-Control": "s-maxage=5, stale-while-revalidate=30" },
    });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}
