"use client";

import { useState } from "react";
import { useActionState } from "react";
import { saveRequest } from "@/app/(app)/aanvragen/actions";
import { TIME_OPTIONS, TIME_PRESETS } from "@/lib/constants";
import { Button, Field, controlClass } from "@/components/ui";

type DateRow = {
  key: string;
  date: string;
  startTime: string;
  endTime: string;
  city: string;
  venue: string;
  override: boolean;
};

function blankDate(): DateRow {
  return {
    key: Math.random().toString(36).slice(2),
    date: "",
    startTime: "09:00",
    endTime: "12:30",
    city: "",
    venue: "",
    override: false,
  };
}

export function RequestForm({
  request,
}: {
  request?: {
    id: string;
    clientName: string;
    title: string;
    defaultCity: string;
    defaultVenue: string;
    dates: DateRow[];
  };
}) {
  const [state, action, pending] = useActionState(saveRequest, { error: "" });
  const [dates, setDates] = useState<DateRow[]>(
    request?.dates?.length ? request.dates : [blankDate()],
  );

  function update(key: string, patch: Partial<DateRow>) {
    setDates((current) => current.map((row) => (row.key === key ? { ...row, ...patch } : row)));
  }

  return (
    <form action={action} className="space-y-8">
      {request ? <input type="hidden" name="id" value={request.id} /> : null}
      <input type="hidden" name="dates" value={JSON.stringify(dates)} />
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Opdrachtgever">
          <input className={controlClass} name="clientName" defaultValue={request?.clientName} required />
        </Field>
        <Field label="Training">
          <input className={controlClass} name="title" defaultValue={request?.title} required />
        </Field>
        <Field label="Standaardplaats">
          <input className={controlClass} name="defaultCity" defaultValue={request?.defaultCity} required />
        </Field>
        <Field label="Zaal of adres" hint="Optioneel. Geldt voor elke datum, tenzij je die apart invult.">
          <input className={controlClass} name="defaultVenue" defaultValue={request?.defaultVenue} />
        </Field>
      </div>

      <div className="space-y-4">
        <h2 className="font-serif text-2xl">Datums</h2>
        {dates.map((row, index) => (
          <div key={row.key} className="space-y-4 rounded-2xl border border-line bg-paper p-5">
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm text-muted">Datum {index + 1}</p>
              {dates.length > 1 ? (
                <button
                  type="button"
                  className="text-sm text-muted hover:text-busy"
                  onClick={() => setDates((current) => current.filter((item) => item.key !== row.key))}
                >
                  Verwijder datum
                </button>
              ) : null}
            </div>
            <Field label="Datum">
              <input
                className={controlClass}
                type="date"
                value={row.date}
                onChange={(event) => update(row.key, { date: event.target.value })}
                required
              />
            </Field>
            <div className="flex flex-wrap gap-2">
              {TIME_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => update(row.key, { startTime: preset.start, endTime: preset.end })}
                  className={`min-h-10 rounded-full border px-3 py-2 text-sm ${
                    row.startTime === preset.start && row.endTime === preset.end
                      ? "border-accent bg-accent-soft text-accent"
                      : "border-line bg-white text-ink"
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Van">
                <select
                  className={controlClass}
                  value={row.startTime}
                  onChange={(event) => update(row.key, { startTime: event.target.value })}
                >
                  {TIME_OPTIONS.map((time) => (
                    <option key={time}>{time}</option>
                  ))}
                </select>
              </Field>
              <Field label="Tot">
                <select
                  className={controlClass}
                  value={row.endTime}
                  onChange={(event) => update(row.key, { endTime: event.target.value })}
                >
                  {TIME_OPTIONS.map((time) => (
                    <option key={time}>{time}</option>
                  ))}
                </select>
              </Field>
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={row.override}
                onChange={(event) => update(row.key, { override: event.target.checked })}
              />
              Andere plaats op deze datum
            </label>
            {row.override ? (
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Plaats">
                  <input
                    className={controlClass}
                    value={row.city}
                    onChange={(event) => update(row.key, { city: event.target.value })}
                  />
                </Field>
                <Field label="Zaal of adres">
                  <input
                    className={controlClass}
                    value={row.venue}
                    onChange={(event) => update(row.key, { venue: event.target.value })}
                  />
                </Field>
              </div>
            ) : null}
          </div>
        ))}
        <Button type="button" variant="secondary" onClick={() => setDates((current) => [...current, blankDate()])}>
          Datum toevoegen
        </Button>
      </div>

      {state.error ? <p className="text-sm text-busy">{state.error}</p> : null}
      <div className="flex items-center gap-4">
        <Button type="submit" disabled={pending}>
          {pending ? "Opslaan" : "Aanvraag opslaan"}
        </Button>
        <Button href="/aanvragen" variant="ghost">
          Terug
        </Button>
      </div>
    </form>
  );
}
