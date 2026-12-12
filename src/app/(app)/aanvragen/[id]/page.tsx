import Link from "next/link";
import { notFound } from "next/navigation";
import { ConfirmDelete } from "@/components/confirm-delete";
import { EmailPanel } from "@/components/email-panel";
import { MatchBoard } from "@/components/match-board";
import { Badge } from "@/components/ui";
import { deleteRequest } from "@/app/(app)/aanvragen/actions";
import { requirePlanner } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { requestStatusLabel } from "@/lib/labels";
import { computeMatch } from "@/lib/matching";
import { buildConfirmationEmail } from "@/lib/messages";
import { formatDutchDate } from "@/lib/time";
import { requestBaseUrl } from "@/lib/url";

export const dynamic = "force-dynamic";

export default async function RequestDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const planner = await requirePlanner();
  const view = await computeMatch(id, planner.name, await requestBaseUrl());
  if (!view) notFound();

  const confirmed = view.request.confirmedTrainerId
    ? await prisma.trainer.findUnique({ where: { id: view.request.confirmedTrainerId } })
    : null;
  const email = confirmed
    ? buildConfirmationEmail({
        trainerName: view.request.confirmedTrainerName || confirmed.name,
        plannerName: planner.name,
        title: view.request.title,
        clientName: view.request.clientName,
        dates: view.schedule,
      })
    : null;

  return (
    <div>
      <Link href="/aanvragen" className="inline-flex rounded-full py-2 text-sm text-muted hover:text-ink">
        Terug naar aanvragen
      </Link>
      <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-serif text-4xl">{view.request.title}</h1>
            <Badge tone={view.request.status === "confirmed" ? "ok" : "neutral"}>
              {requestStatusLabel(view.request.status)}
            </Badge>
          </div>
          <p className="mt-2 text-muted">{view.request.clientName}</p>
        </div>
        <div className="flex items-center gap-4">
          <Link href={`/aanvragen/${id}/bewerken`} className="inline-flex rounded-full px-3 py-2 text-sm text-muted hover:text-ink">
            Bewerken
          </Link>
          <ConfirmDelete action={deleteRequest} hidden={{ id }} label="Verwijder aanvraag" />
        </div>
      </div>

      <ol className="mt-8 space-y-2">
        {view.schedule.map((date) => (
          <li key={`${date.date}-${date.startTime}`} className="flex flex-wrap gap-x-4 text-sm">
            <span>{formatDutchDate(date.date)}</span>
            <span className="text-muted">
              {date.startTime} tot {date.endTime}
            </span>
            <span>{date.venue ? `${date.venue}, ${date.city}` : date.city}</span>
          </li>
        ))}
      </ol>

      <MatchBoard view={view} />

      {email && confirmed ? (
        <EmailPanel
          requestId={id}
          trainerName={view.request.confirmedTrainerName || confirmed.name}
          subject={email.subject}
          preview={email.text}
          downloadUrl={`/api/aanvragen/${id}/uitnodiging.ics`}
          emailConfigured={Boolean(process.env.RESEND_API_KEY)}
        />
      ) : null}
    </div>
  );
}
