"use client";

import { useState } from "react";

export function ConfirmDelete({
  action,
  label = "Verwijder",
  confirmLabel = "Ja, verwijder",
  hidden,
}: {
  action: (formData: FormData) => void | Promise<void>;
  label?: string;
  confirmLabel?: string;
  hidden?: Record<string, string>;
}) {
  const [open, setOpen] = useState(false);
  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="text-sm text-muted hover:text-busy">
        {label}
      </button>
    );
  }
  return (
    <form action={action} className="flex items-center gap-3">
      {hidden
        ? Object.entries(hidden).map(([key, value]) => <input key={key} type="hidden" name={key} value={value} />)
        : null}
      <button type="submit" className="text-sm text-busy">
        {confirmLabel}
      </button>
      <button type="button" onClick={() => setOpen(false)} className="text-sm text-muted">
        Annuleer
      </button>
    </form>
  );
}
