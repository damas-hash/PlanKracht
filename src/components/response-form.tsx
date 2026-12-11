"use client";

import { useActionState } from "react";
import { respondAction } from "@/app/reageer/actions";
import { controlClass } from "@/components/ui";

export function ResponseForm({ token, note }: { token: string; note: string }) {
  const [state, action, pending] = useActionState(respondAction, { error: "" });
  return (
    <form action={action} className="mt-8 space-y-3">
      <input type="hidden" name="token" value={token} />
      <button
        name="status"
        value="yes"
        disabled={pending}
        className="w-full rounded-2xl bg-accent px-4 py-4 text-base text-white disabled:opacity-50"
      >
        Ja, ik kan
      </button>
      <button
        name="status"
        value="discuss"
        disabled={pending}
        className="w-full rounded-2xl border border-line bg-paper px-4 py-4 text-base disabled:opacity-50"
      >
        Even overleggen
      </button>
      <button
        name="status"
        value="no"
        disabled={pending}
        className="w-full rounded-2xl border border-line bg-paper px-4 py-4 text-base text-muted disabled:opacity-50"
      >
        Nee, lukt niet
      </button>
      <label className="block pt-3 text-sm">
        Wil je iets toelichten?
        <textarea className={`${controlClass} mt-1.5 min-h-28`} name="note" defaultValue={note} maxLength={1000} />
      </label>
      {state.error ? <p className="text-sm text-busy">{state.error}</p> : null}
    </form>
  );
}
