"use client";

import { useActionState } from "react";
import { createMarket } from "@/app/admin/actions";

const initialState = null;

export default function CreateMarketForm() {
  const [state, formAction, pending] = useActionState(createMarket, initialState);

  return (
    <form action={formAction} className="space-y-3 rounded-lg border border-zinc-200 p-4 dark:border-zinc-800">
      <h3 className="font-medium">Create market</h3>

      <Field label="Question" name="question" required placeholder="Who wins General Secretary?" />
      <Field label="Slug" name="slug" required placeholder="gs-race" />
      <Field
        label="Resolution source"
        name="resolution_source"
        required
        placeholder="Result declared by the Election Commission on the SWD notice board"
      />
      <Field label="Description (optional)" name="description" />
      <Field label="Category (optional)" name="category" placeholder="elections" />

      <div className="grid grid-cols-2 gap-3">
        <Field label="Liquidity (b)" name="b" type="number" defaultValue="30000" />
        <Field label="Closes at" name="closes_at" type="datetime-local" required />
      </div>

      <fieldset className="space-y-2">
        <legend className="mb-1 text-xs text-zinc-500">Outcomes (at least 2)</legend>
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <input
            key={i}
            name="outcome_label"
            placeholder={i < 2 ? `Outcome ${i + 1} (required)` : `Outcome ${i + 1} (optional)`}
            className="w-full rounded-md border border-zinc-300 px-3 py-1.5 text-sm dark:border-zinc-700 dark:bg-zinc-950"
          />
        ))}
      </fieldset>

      {state && !state.ok && <p className="text-sm text-red-600">{state.error}</p>}
      {state && state.ok && <p className="text-sm text-emerald-600">Market created as a draft.</p>}

      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-40 dark:bg-zinc-50 dark:text-zinc-900"
      >
        {pending ? "Creating…" : "Create as draft"}
      </button>
    </form>
  );
}

function Field({
  label,
  name,
  type = "text",
  required,
  placeholder,
  defaultValue,
}: {
  label: string;
  name: string;
  type?: string;
  required?: boolean;
  placeholder?: string;
  defaultValue?: string;
}) {
  return (
    <label className="block text-xs text-zinc-500">
      {label}
      <input
        name={name}
        type={type}
        required={required}
        placeholder={placeholder}
        defaultValue={defaultValue}
        className="mt-1 w-full rounded-md border border-zinc-300 px-3 py-1.5 text-sm text-zinc-900 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
      />
    </label>
  );
}
