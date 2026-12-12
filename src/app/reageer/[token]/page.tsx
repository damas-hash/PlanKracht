import { notFound } from "next/navigation";
import { ResponseForm } from "@/components/response-form";
import { prisma } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { responseStatusLabel } from "@/lib/labels";
import { locationLine, shortOverlapNote } from "@/lib/messages";
import { parseSnapshot } from "@/lib/snapshot";
import { formatDutchDateLong } from "@/lib/time";

export const dynamic = "force-dynamic";

export default async function RespondPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  await ensureSeeded();
  const outreach = await prisma.outreach.findUnique({ where: { token } });
  if (!outreach) notFound();
  const snapshot = parseSnapshot(outreach.snapshot);
  if (!snapshot) {
    return (
      <main className="mx-auto flex min-h-screen max-w-lg flex-col justify-center px-5">
        <p className="font-serif text-2xl">PlanKracht</p>
        <h1 className="mt-6 font-serif text-3xl">Deze uitnodiging is niet compleet</h1>
        <p className="mt-3 text-muted">Vraag de planner om een nieuwe link.</p>
      </main>
    );
  }

  return (
    <main className="mx-auto min-h-screen max-w-lg px-5 py-12">
      <p className="font-serif text-2xl">PlanKracht</p>
      <h1 className="mt-8 font-serif text-4xl leading-tight">{snapshot.title}</h1>
      <p className="mt-3 text-muted">voor {snapshot.clientName}</p>
      <p className="mt-6 text-sm leading-relaxed text-muted">
        Dit is een vraag, nog geen bevestiging. De planner kijkt naar je reactie en neemt daarna contact op.
      </p>
      <ul className="mt-8 space-y-4">
        {snapshot.dates.map((date) => {
          const note = shortOverlapNote(date);
          return (
            <li key={`${date.date}-${date.startTime}`} className="rounded-2xl border border-line bg-paper p-4">
              <p>{formatDutchDateLong(date.date)}</p>
              <p className="mt-1 whitespace-nowrap text-sm text-muted">
                {date.startTime} tot {date.endTime}
              </p>
              <p className="mt-1 text-sm">{locationLine(date.city, date.venue)}</p>
              {note ? (
                <p className="mt-3 text-sm leading-relaxed">
                  Op {formatDutchDateLong(date.date)} zie ik iets van{" "}
                  {date.busyRanges.map((range, index) => (
                    <span key={range}>
                      {index > 0 ? " en " : null}
                      <span className="whitespace-nowrap">{range}</span>
                    </span>
                  ))}
                  . Kun je kijken of dat te verschuiven is?
                </p>
              ) : null}
            </li>
          );
        })}
      </ul>
      {outreach.status !== "pending" ? (
        <div className="mt-8 rounded-2xl bg-accent-soft px-4 py-4">
          <p className="font-medium text-accent">Dank je, je reactie is opgeslagen.</p>
          <p className="mt-1 text-sm">{responseStatusLabel(outreach.status)}</p>
          {outreach.note ? <p className="mt-1 text-sm text-muted">{outreach.note}</p> : null}
          <p className="mt-2 text-sm text-muted">Je kunt je keuze hieronder nog aanpassen.</p>
        </div>
      ) : (
        <p className="mt-8 text-sm text-muted">Laat weten of het lukt.</p>
      )}
      <ResponseForm token={token} note={outreach.note} />
    </main>
  );
}
