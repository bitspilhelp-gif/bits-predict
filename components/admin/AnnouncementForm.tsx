"use client";

import { useActionState } from "react";
import { updateAnnouncement } from "@/app/admin/actions";

const initialState = null;

export default function AnnouncementForm({ initialBody }: { initialBody: string }) {
  const [state, formAction, pending] = useActionState(updateAnnouncement, initialState);

  return (
    <form action={formAction} className="space-y-3 rounded-lg border border-zinc-200 p-4 dark:border-zinc-800">
      <h3 className="font-medium">Announcement</h3>
      <p className="text-xs text-zinc-500">Shown on the /announcements page. Leave blank to show nothing.</p>

      <textarea
        name="body"
        rows={5}
        maxLength={2000}
        defaultValue={initialBody}
        placeholder="e.g. Polling for SU President closes Friday 6pm — resolution follows within 24h."
        className="w-full rounded-md border border-zinc-300 px-3 py-1.5 text-sm text-zinc-900 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
      />

      {state && !state.ok && <p className="text-sm text-red-600">{state.error}</p>}
      {state && state.ok && <p className="text-sm text-emerald-600">Announcement updated.</p>}

      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-40 dark:bg-zinc-50 dark:text-zinc-900"
      >
        {pending ? "Saving…" : "Save announcement"}
      </button>
    </form>
  );
}
