import Link from "next/link";
import { notFound } from "next/navigation";
import { RequestForm } from "@/components/request-form";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function EditRequestPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const request = await prisma.trainingRequest.findUnique({
    where: { id },
    include: { dates: { orderBy: { sortOrder: "asc" } }, outreaches: true },
  });
  if (!request) notFound();

  return (
    <div className="max-w-3xl">
      <Link href={`/aanvragen/${id}`} className="text-sm text-muted hover:text-ink">
        Terug naar de aanvraag
      </Link>
      <h1 className="mt-4 font-serif text-4xl">Aanvraag bewerken</h1>
      {request.outreaches.length > 0 ? (
        <p className="mt-3 text-sm text-muted">
          Uitnodigingen die al verstuurd zijn, houden de gegevens van dat moment tot je ze opnieuw vraagt en er nog geen
          reactie is.
        </p>
      ) : null}
      <div className="mt-10">
        <RequestForm
          request={{
            id: request.id,
            clientName: request.clientName,
            title: request.title,
            defaultCity: request.defaultCity,
            defaultVenue: request.defaultVenue,
            dates: request.dates.map((date) => ({
              key: date.id,
              date: date.date,
              startTime: date.startTime,
              endTime: date.endTime,
              city: date.city,
              venue: date.venue,
              override: Boolean(date.city || date.venue),
            })),
          }}
        />
      </div>
    </div>
  );
}
