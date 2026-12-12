import Link from "next/link";
import { Badge, Button } from "@/components/ui";
import { prisma } from "@/lib/db";
import { requestStatusLabel } from "@/lib/labels";
import { formatDutchDate } from "@/lib/time";

export const dynamic = "force-dynamic";

export default async function RequestsPage() {
  const requests = await prisma.trainingRequest.findMany({
    include: { dates: { orderBy: { sortOrder: "asc" } } },
    orderBy: { updatedAt: "desc" },
  });

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-4xl">Aanvragen</h1>
          <p className="mt-2 text-muted">De trainingen die je nog moet invullen, of net hebt bevestigd.</p>
        </div>
        <Button href="/aanvragen/nieuw">Nieuwe aanvraag</Button>
      </div>
      {requests.length === 0 ? (
        <p className="mt-12 text-muted">Er staan nog geen aanvragen. Voeg de eerste toe.</p>
      ) : (
        <ul className="mt-10 space-y-3">
          {requests.map((request) => {
            const place = request.dates[0]?.city || request.defaultCity;
            const when =
              request.dates.length === 0
                ? "Nog geen datum"
                : request.dates.length === 1
                  ? `${formatDutchDate(request.dates[0].date)}, ${request.dates[0].startTime}`
                  : `${request.dates.length} datums, vanaf ${formatDutchDate(request.dates[0].date)}`;
            return (
              <li key={request.id}>
                <Link
                  href={`/aanvragen/${request.id}`}
                  className="block rounded-2xl border border-line bg-paper px-5 py-5 shadow-card transition hover:border-ink/20"
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-3">
                    <h2 className="font-serif text-2xl">{request.title}</h2>
                    <Badge tone={request.status === "confirmed" ? "ok" : "neutral"}>
                      {requestStatusLabel(request.status)}
                    </Badge>
                  </div>
                  <p className="mt-1 text-muted">{request.clientName}</p>
                  <p className="mt-3 text-sm">
                    {when}
                    {place ? ` · ${place}` : ""}
                  </p>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
