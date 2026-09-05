"use client";

import { useActionState, useState } from "react";
import { excludeEmailsFromLeaderboard, includeEmailsInLeaderboard } from "@/app/admin/actions";

const initialState = null;

export default function ExcludeLeaderboardForm() {
  const [excludeState, excludeAction, excludePending] = useActionState(excludeEmailsFromLeaderboard, initialState);
  const [includeState, includeAction, includePending] = useActionState(includeEmailsInLeaderboard, initialState);
  const [mode, setMode] = useState<"exclude" | "restore">("exclude");

  return (
    <div className="space-y-4 rounded-lg border border-zinc-200 p-4 dark:border-zinc-800">
      <div>
        <h3 className="font-medium">Leaderboard Visibility Controls</h3>
        <p className="text-xs text-zinc-500">
          Exclude specific emails from showing up in public rankings.
        </p>
      </div>

      <div className="flex gap-2 border-b border-zinc-200 pb-2 text-xs dark:border-zinc-800">
        <button
          type="button"
          onClick={() => setMode("exclude")}
          className={`px-3 py-1 font-medium rounded ${
            mode === "exclude" ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900" : "text-zinc-500"
          }`}
        >
          Exclude Emails
        </button>
        <button
          type="button"
          onClick={() => setMode("restore")}
          className={`px-3 py-1 font-medium rounded ${
            mode === "restore" ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900" : "text-zinc-500"
          }`}
        >
          Restore Emails
        </button>
      </div>

      {mode === "exclude" ? (
        <form action={excludeAction} className="space-y-3">
          <textarea
            name="emails"
            rows={3}
            required
            placeholder="Enter emails separated by comma or newlines (e.g. f20220123@pilani.bits-pilani.ac.in)"
            className="w-full rounded-md border border-zinc-300 px-3 py-1.5 font-mono text-xs text-zinc-900 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
          />

          {excludeState && !excludeState.ok && <p className="text-xs text-red-600">{excludeState.error}</p>}
          {excludeState && excludeState.ok && (
            <p className="text-xs text-emerald-600">Emails successfully excluded from leaderboard.</p>
          )}

          <button
            type="submit"
            disabled={excludePending}
            className="w-full rounded-md bg-zinc-900 px-4 py-2 text-xs font-medium text-white disabled:opacity-40 dark:bg-zinc-50 dark:text-zinc-900"
          >
            {excludePending ? "Updating…" : "Exclude from Leaderboard"}
          </button>
        </form>
      ) : (
        <form action={includeAction} className="space-y-3">
          <textarea
            name="emails"
            rows={3}
            required
            placeholder="Enter emails to restore to the leaderboard"
            className="w-full rounded-md border border-zinc-300 px-3 py-1.5 font-mono text-xs text-zinc-900 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
          />

          {includeState && !includeState.ok && <p className="text-xs text-red-600">{includeState.error}</p>}
          {includeState && includeState.ok && (
            <p className="text-xs text-emerald-600">Emails successfully restored to leaderboard.</p>
          )}

          <button
            type="submit"
            disabled={includePending}
            className="w-full rounded-md bg-zinc-900 px-4 py-2 text-xs font-medium text-white disabled:opacity-40 dark:bg-zinc-50 dark:text-zinc-900"
          >
            {includePending ? "Updating…" : "Restore to Leaderboard"}
          </button>
        </form>
      )}
    </div>
  );
}
