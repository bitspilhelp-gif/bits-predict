import { Logo } from "@/components/Logo";
import { createClient } from "@/lib/supabase/server";
import type { Announcement } from "@/lib/types";

export default async function AnnouncementsPage() {
  const supabase = await createClient();
  const { data } = await supabase.from("announcements").select("*").eq("id", 1).single();
  const announcement = data as Announcement | null;
  const body = announcement?.body?.trim() ?? "";

  return (
    <main className="mx-auto max-w-2xl space-y-6 p-4">
      <div className="flex items-center gap-4 border-b-2 border-white pb-4">
        <Logo size={48} className="shrink-0 text-acid" />
        <div>
          <h1 className="text-3xl font-bold uppercase tracking-tight text-foreground">Announcements</h1>
          <p className="mt-0.5 font-mono text-xs text-steel">Operator notices — market status, resolutions, changes.</p>
        </div>
      </div>

      {body ? (
        <section className="border-2 border-acid bg-black p-4 shadow-brutal">
          <p className="whitespace-pre-wrap font-mono text-sm leading-relaxed text-foreground">{body}</p>
          {announcement?.updated_at && (
            <p className="mt-4 border-t border-white/20 pt-2 font-mono text-[11px] text-steel">
              Last updated {new Date(announcement.updated_at).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })}
            </p>
          )}
        </section>
      ) : (
        <p className="border-2 border-white/20 bg-black p-4 font-mono text-xs text-steel">
          No announcements right now.
        </p>
      )}
    </main>
  );
}
