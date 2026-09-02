"use client";

import { useActionState } from "react";
import Link from "next/link";
import { openMarket, closeMarket, resolveMarket, voidMarket } from "@/app/admin/actions";
import type { Market, Outcome } from "@/lib/types";
import { formatPoints } from "@/lib/format";

export default function MarketAdminCard({
  market,
  outcomes,
}: {
  market: Market;
  outcomes: Outcome[];
}) {
  const [openState, openAction, openPending] = useActionState(openMarket.bind(null, market.id), null);
  const [closeState, closeAction, closePending] = useActionState(closeMarket.bind(null, market.id), null);
  const [resolveState, resolveAction, resolvePending] = useActionState(
    resolveMarket.bind(null, market.id),
    null
  );
  const [voidState, voidAction, voidPending] = useActionState(voidMarket.bind(null, market.id), null);

  return (
    <div className="rounded-lg border border-zinc-200 p-4 dark:border-zinc-800">
      <div className="flex items-start justify-between gap-3">
        <div>
          <Link href={`/m/${market.slug}`} className="font-medium hover:underline">
            {market.question}
          </Link>
          <div className="text-xs text-zinc-500">
            {market.slug} · b={formatPoints(market.b)} · closes {new Date(market.closes_at).toLocaleString()}
          </div>
        </div>
        <span className="shrink-0 rounded bg-zinc-100 px-2 py-0.5 text-xs dark:bg-zinc-900">
          {market.status}
        </span>
      </div>

      {market.status === "draft" && (
        <form action={openAction} className="mt-3">
          <button
            type="submit"
            disabled={openPending}
            className="rounded-md bg-zinc-900 px-3 py-1.5 text-sm text-white disabled:opacity-40 dark:bg-zinc-50 dark:text-zinc-900"
          >
            {openPending ? "Opening…" : "Open for trading"}
          </button>
          {openState && !openState.ok && <p className="mt-1 text-sm text-red-600">{openState.error}</p>}
        </form>
      )}

      {(market.status === "open" || market.status === "closed") && (
        <div className="mt-3 space-y-3">
          {market.status === "open" && (
            <form action={closeAction}>
              <button
                type="submit"
                disabled={closePending}
                className="rounded-md border border-zinc-300 px-3 py-1.5 text-sm disabled:opacity-40 dark:border-zinc-700"
              >
                {closePending ? "Closing…" : "Close trading"}
              </button>
              {closeState && !closeState.ok && <p className="mt-1 text-sm text-red-600">{closeState.error}</p>}
            </form>
          )}

          <form action={resolveAction} className="flex flex-wrap items-end gap-2">
            <label className="text-xs text-zinc-500">
              Resolve to
              <select
                name="outcome_id"
                required
                className="mt-1 block rounded-md border border-zinc-300 px-2 py-1.5 text-sm dark:border-zinc-700 dark:bg-zinc-950"
              >
                <option value="">Pick winning outcome…</option>
                {outcomes.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.label}
                  </option>
                ))}
              </select>
            </label>
            <input
              name="note"
              placeholder="Resolution note (optional)"
              className="rounded-md border border-zinc-300 px-2 py-1.5 text-sm dark:border-zinc-700 dark:bg-zinc-950"
            />
            <button
              type="submit"
              disabled={resolvePending}
              className="rounded-md bg-emerald-600 px-3 py-1.5 text-sm text-white disabled:opacity-40"
            >
              {resolvePending ? "Resolving…" : "Resolve"}
            </button>
          </form>
          {resolveState && !resolveState.ok && <p className="text-sm text-red-600">{resolveState.error}</p>}

          <form action={voidAction} className="flex flex-wrap items-end gap-2">
            <input
              name="note"
              required
              placeholder="Void reason (required)"
              className="rounded-md border border-zinc-300 px-2 py-1.5 text-sm dark:border-zinc-700 dark:bg-zinc-950"
            />
            <button
              type="submit"
              disabled={voidPending}
              className="rounded-md bg-red-600 px-3 py-1.5 text-sm text-white disabled:opacity-40"
            >
              {voidPending ? "Voiding…" : "Void"}
            </button>
          </form>
          {voidState && !voidState.ok && <p className="text-sm text-red-600">{voidState.error}</p>}
        </div>
      )}

      {market.status === "resolved" && (
        <p className="mt-3 text-sm text-zinc-500">
          Resolved{market.resolution_note ? `: ${market.resolution_note}` : "."}
        </p>
      )}
      {market.status === "void" && (
        <p className="mt-3 text-sm text-zinc-500">
          Voided{market.resolution_note ? `: ${market.resolution_note}` : "."}
        </p>
      )}
    </div>
  );
}
