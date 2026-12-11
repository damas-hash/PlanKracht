"use client";

import { useActionState } from "react";
import { addBusyBlock } from "@/app/(app)/trainers/actions";
import { Button, controlClass } from "@/components/ui";

export function BusyForm({ trainerId }: { trainerId: string }) {
  const [state, action, pending] = useActionState(addBusyBlock, { error: "" });
  return (
    <form action={action} className="mt-4 grid gap-3 sm:grid-cols-[1fr_8rem_8rem_auto] sm:items-end">
      <input type="hidden" name="trainerId" value={trainerId} />
      <label className="block text-sm">
        Datum
        <input className={`${controlClass} mt-1.5`} type="date" name="date" required />
      </label>
      <label className="block text-sm">
        Van
        <input className={`${controlClass} mt-1.5`} type="time" name="start" required />
      </label>
      <label className="block text-sm">
        Tot
        <input className={`${controlClass} mt-1.5`} type="time" name="end" required />
      </label>
      <Button type="submit" variant="secondary" disabled={pending}>
        Blok toevoegen
      </Button>
      {state.error ? <p className="text-sm text-busy sm:col-span-4">{state.error}</p> : null}
    </form>
  );
}
