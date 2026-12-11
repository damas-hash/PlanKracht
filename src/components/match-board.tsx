"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { confirmTrainer, createOutreach, updateSettings } from "@/app/(app)/aanvragen/actions";
import { Badge, Button } from "@/components/ui";
import { FIXED_BUFFERS, OVERLAP_OPTIONS, type OverlapSetting, type TravelMode } from "@/lib/constants";
import { availabilityLabel, responseStatusLabel } from "@/lib/labels";
import type { MatchDate, MatchView } from "@/lib/matching";

export function MatchBoard({ view }: { view: MatchView }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [mode, setMode] = useState<TravelMode>(view.request.travelMode);
  const [buffer, setBuffer] = useState(view.request.fixedBufferMin);
  const [overlap, setOverlap] = useState<OverlapSetting>(view.request.overlapThreshold);
  const [selected, setSelected] = useState<string[]>([]);
  const [inviteError, setInviteError] = useState("");
  const [copied, setCopied] = useState<string | null>(null);
  const suggested = view.trainers.find((trainer) => trainer.outreach?.status === "yes")?.id ?? "";
  const [confirmId, setConfirmId] = useState(view.request.confirmedTrainerId || suggested);

  useEffect(() => {
    setMode(view.request.travelMode);
    setBuffer(view.request.fixedBufferMin);
    setOverlap(view.request.overlapThreshold);
  }, [view.request.travelMode, view.request.fixedBufferMin, view.request.overlapThreshold]);

  const waiting = view.trainers.some((trainer) => trainer.outreach?.status === "pending");
  useEffect(() => {
    if (!waiting) return;
    const timer = setInterval(() => router.refresh(), 12000);
    return () => clearInterval(timer);
  }, [waiting, router]);

  function save(next: { travelMode: TravelMode; fixedBufferMin: number; overlapThreshold: OverlapSetting }) {
    startTransition(async () => {
      await updateSettings({ requestId: view.request.id, ...next });
      router.refresh();
    });
  }

  function toggle(id: string) {
    setSelected((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));
  }

  async function invite() {
    setInviteError("");
    try {
      await createOutreach(view.request.id, selected);
      setSelected([]);
      router.refresh();
    } catch {
      setInviteError("Het maken van de uitnodiging lukte niet.");
    }
  }

  async function confirm() {
    if (!confirmId) return;
    await confirmTrainer(view.request.id, confirmId);
    router.refresh();
  }

  async function copy(id: string, message: string) {
    try {
      await navigator.clipboard.writeText(message);
      setCopied(id);
      window.setTimeout(() => setCopied((current) => (current === id ? null : current)), 2000);
    } catch {
      setCopied("fout");
    }
  }

  return (
    <div className={selected.length ? "pb-28" : ""}>
      <section className="mt-10 space-y-6">
        <div>
          <h2 className="font-serif text-2xl">Reistijd en overlap</h2>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
            De reistijd is een richttijd vanuit de woonplaats. Een freelancer kan die dag ook vanaf een andere opdracht
            komen. {view.travelNote} Een trainer met een langere rit blijft gewoon kiesbaar.
          </p>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
          <div role="radiogroup" aria-label="Reistijd" className="flex flex-wrap gap-2">
            <Choice
              pressed={mode === "automatic"}
              onClick={() => {
                setMode("automatic");
                save({ travelMode: "automatic", fixedBufferMin: buffer, overlapThreshold: overlap });
              }}
            >
              Automatische reistijd + 15 min
            </Choice>
            <Choice
              pressed={mode === "fixed"}
              onClick={() => {
                setMode("fixed");
                save({ travelMode: "fixed", fixedBufferMin: buffer, overlapThreshold: overlap });
              }}
            >
              Vaste reistijdbuffer
            </Choice>
          </div>
          {mode === "fixed" ? (
            <div role="radiogroup" aria-label="Vaste buffer" className="flex gap-2">
              {FIXED_BUFFERS.map((minutes) => (
                <Choice
                  key={minutes}
                  pressed={buffer === minutes}
                  onClick={() => {
                    setBuffer(minutes);
                    save({ travelMode: "fixed", fixedBufferMin: minutes, overlapThreshold: overlap });
                  }}
                >
                  {minutes} min
                </Choice>
              ))}
            </div>
          ) : null}
        </div>
        <div>
          <p className="mb-2 text-sm text-muted">Korte overlap</p>
          <div role="radiogroup" aria-label="Korte overlap" className="flex flex-wrap gap-2">
            {OVERLAP_OPTIONS.map((option) => (
              <Choice
                key={option.value}
                pressed={overlap === option.value}
                onClick={() => {
                  setOverlap(option.value);
                  save({ travelMode: mode, fixedBufferMin: buffer, overlapThreshold: option.value });
                }}
              >
                {option.label}
              </Choice>
            ))}
          </div>
          <p className="mt-2 max-w-2xl text-sm text-muted">
            Een uitroepteken betekent dat alleen een kort blok overlapt. De trainer blijft beschikbaar om te vragen of
            dat verschoven kan worden.
          </p>
        </div>
        {pending ? <p className="text-sm text-muted">Even opnieuw rekenen.</p> : null}
      </section>

      <section className="mt-12">
        <h2 className="font-serif text-2xl">Trainers</h2>
        <p className="mt-2 text-sm text-muted">Eerst helemaal vrij, dan een korte overlap, dan bezet. Daarbinnen de kortste rit.</p>
        <div className="mt-6 space-y-4">
          {view.trainers.map((trainer) => (
            <article key={trainer.id} className="rounded-2xl border border-line bg-paper p-5 shadow-card">
              <div className="flex items-start gap-3">
                <input
                  type="checkbox"
                  className="mt-1.5 h-5 w-5 accent-accent"
                  checked={selected.includes(trainer.id)}
                  onChange={() => toggle(trainer.id)}
                  aria-label={`Selecteer ${trainer.name}`}
                />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline justify-between gap-3">
                    <h3 className="font-serif text-2xl">{trainer.name}</h3>
                    <Badge tone={trainer.overall === "busy" ? "busy" : trainer.overall === "short" ? "warn" : "ok"}>
                      {trainer.overall === "short" ? (
                        <>
                          <span aria-hidden="true">!</span> Korte overlap
                        </>
                      ) : (
                        availabilityLabel(trainer.overall)
                      )}
                    </Badge>
                  </div>
                  <p className="mt-1 text-sm text-muted">
                    {trainer.city} · voorkeur tot {trainer.maxTravelMinutes} min
                    {trainer.specialties.length ? ` · ${trainer.specialties.join(", ")}` : ""}
                  </p>
                  {trainer.icsError ? (
                    <p className="mt-2 text-sm text-warn">De agendalink reageerde niet. Ik gebruik alleen de lokale blokken.</p>
                  ) : null}
                  <ul className="mt-4">
                    {trainer.dates.map((date) => (
                      <DateLine key={`${date.date}-${date.startTime}`} date={date} mode={mode} buffer={buffer} />
                    ))}
                  </ul>
                  {trainer.outreach ? (
                    <div className="mt-4 space-y-3 border-t border-line pt-4">
                      <p className="text-sm">
                        Reactie: {responseStatusLabel(trainer.outreach.status)}
                        {trainer.outreach.note ? <span className="text-muted"> · {trainer.outreach.note}</span> : null}
                      </p>
                      <details>
                        <summary className="text-sm text-accent">Bericht voor WhatsApp</summary>
                        <pre className="mt-3 whitespace-pre-wrap rounded-xl bg-bg p-4 font-sans text-sm leading-relaxed">
                          {trainer.outreach.message}
                        </pre>
                        <div className="mt-3 flex flex-wrap gap-3">
                          <Button type="button" variant="secondary" onClick={() => copy(trainer.id, trainer.outreach?.message || "")}>
                            {copied === trainer.id ? "Gekopieerd" : "Kopieer"}
                          </Button>
                          {trainer.outreach.href ? (
                            <a
                              href={trainer.outreach.href}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center rounded-full border border-line bg-paper px-4 py-2 text-sm"
                            >
                              Open WhatsApp
                            </a>
                          ) : null}
                        </div>
                        {copied === "fout" ? (
                          <p className="mt-2 text-sm text-muted">Kopiëren lukte niet. Selecteer de tekst zelf.</p>
                        ) : null}
                      </details>
                    </div>
                  ) : null}
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="mt-12 max-w-xl">
        <h2 className="font-serif text-2xl">Bevestigen</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Jij kiest de trainer. Een ja van de trainer is een antwoord, nog geen boeking.
        </p>
        <label className="mt-4 block text-sm">
          Trainer
          <select
            className="mt-1.5 w-full rounded-xl border border-line bg-white px-3 py-2.5"
            value={confirmId}
            onChange={(event) => setConfirmId(event.target.value)}
          >
            <option value="">Kies een trainer</option>
            {view.trainers.map((trainer) => (
              <option key={trainer.id} value={trainer.id}>
                {trainer.name}
                {trainer.outreach ? ` · ${responseStatusLabel(trainer.outreach.status)}` : ""}
              </option>
            ))}
          </select>
        </label>
        <Button type="button" className="mt-4" onClick={confirm} disabled={!confirmId}>
          Bevestig inzet
        </Button>
      </section>

      {inviteError ? <p className="mt-4 text-sm text-busy">{inviteError}</p> : null}
      {selected.length > 0 ? (
        <div className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-paper/95 backdrop-blur">
          <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-6 py-4">
            <p className="text-sm">
              {selected.length === 1 ? "1 trainer geselecteerd" : `${selected.length} trainers geselecteerd`}
            </p>
            <Button type="button" onClick={invite}>
              Vraag om een reactie
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function Choice({
  pressed,
  onClick,
  children,
}: {
  pressed: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={pressed}
      onClick={onClick}
      className={`min-h-10 rounded-full border px-3 py-2 text-sm ${
        pressed ? "border-accent bg-accent-soft text-accent" : "border-line bg-paper text-ink"
      }`}
    >
      {children}
    </button>
  );
}

function DateLine({ date, mode, buffer }: { date: MatchDate; mode: TravelMode; buffer: number }) {
  return (
    <li className="border-t border-line py-3 text-sm">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <span>{date.label}</span>
        <span className="text-muted">
          {date.startTime} tot {date.endTime}
        </span>
        <span>{date.city}</span>
        <span className="text-muted">
          {mode === "fixed"
            ? `buffer ${buffer} min · rijden ongeveer ${date.driveMinutes} min`
            : `${date.driveMinutes} min rijden + 15 min parkeren`}
        </span>
        <Badge tone={date.status === "busy" ? "busy" : date.status === "short" ? "warn" : "ok"}>
          {date.status === "short" ? (
            <span className="whitespace-nowrap">
              <span aria-hidden="true">!</span> {date.busyRanges.join(", ") || "Korte overlap"}
            </span>
          ) : (
            availabilityLabel(date.status)
          )}
        </Badge>
        {date.abovePreference ? <Badge tone="warn">Boven voorkeur</Badge> : null}
      </div>
      {!date.recognized ? <p className="mt-1 text-muted">Plaats niet herkend, dit is een ruwe schatting.</p> : null}
      {date.status === "short" ? (
        <p className="mt-1 text-muted">
          Kijk of <span className="whitespace-nowrap">{date.busyRanges.join(" en ") || "dit blok"}</span> te
          verschuiven is.
        </p>
      ) : null}
      {date.status === "busy" && date.busyRanges.length > 0 ? (
        <p className="mt-1 text-muted">{date.busyRanges.join(", ")}</p>
      ) : null}
    </li>
  );
}
