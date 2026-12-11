import Link from "next/link";
import { notFound } from "next/navigation";
import { deleteBusyBlock, deleteTrainer } from "@/app/(app)/trainers/actions";
import { BusyForm } from "@/components/busy-form";
import { ConfirmDelete } from "@/components/confirm-delete";
import { TrainerForm } from "@/components/trainer-form";
import { prisma } from "@/lib/db";
import { tagsToInput } from "@/lib/tags";
import { amsterdamParts, formatDutchDate, formatTimeAmsterdam } from "@/lib/time";

export const dynamic = "force-dynamic";

export default async function EditTrainerPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const trainer = await prisma.trainer.findUnique({
    where: { id },
    include: { busyBlocks: { orderBy: { start: "asc" } } },
  });
  if (!trainer) notFound();

  return (
    <div className="max-w-3xl">
      <Link href="/trainers" className="text-sm text-muted hover:text-ink">
        Terug naar trainers
      </Link>
      <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
        <h1 className="font-serif text-4xl">{trainer.name}</h1>
        <ConfirmDelete action={deleteTrainer} hidden={{ id: trainer.id }} label="Verwijder trainer" />
      </div>
      <div className="mt-10">
        <TrainerForm
          trainer={{
            id: trainer.id,
            name: trainer.name,
            email: trainer.email,
            phone: trainer.phone,
            city: trainer.city,
            maxTravelMinutes: trainer.maxTravelMinutes,
            specialties: tagsToInput(trainer.specialties),
            icsUrl: trainer.icsUrl ?? "",
          }}
        />
      </div>

      <section className="mt-14 border-t border-line pt-10">
        <h2 className="font-serif text-2xl">Lokale bezette blokken</h2>
        <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted">
          Alleen begin en einde, voor de demo of een handmatige blokkade. Een ICS-link wordt live gelezen en niet
          opgeslagen. Onderwerpen uit een agenda komen niet binnen.
        </p>
        {trainer.busyBlocks.length === 0 ? (
          <p className="mt-4 text-sm text-muted">Nog geen lokale blokken.</p>
        ) : (
          <ul className="mt-4 divide-y divide-line">
            {trainer.busyBlocks.map((block) => (
              <li key={block.id} className="flex items-center justify-between gap-4 py-3 text-sm">
                <span>
                  {formatDutchDate(isoDate(block.start))} · {formatTimeAmsterdam(block.start)} -{" "}
                  {formatTimeAmsterdam(block.end)}
                </span>
                <form action={deleteBusyBlock}>
                  <input type="hidden" name="id" value={block.id} />
                  <input type="hidden" name="trainerId" value={trainer.id} />
                  <button type="submit" className="text-muted hover:text-busy">
                    Weghalen
                  </button>
                </form>
              </li>
            ))}
          </ul>
        )}
        <BusyForm trainerId={trainer.id} />
      </section>
    </div>
  );
}

function isoDate(date: Date): string {
  const parts = amsterdamParts(date);
  const month = String(parts.month).padStart(2, "0");
  const day = String(parts.day).padStart(2, "0");
  return `${parts.year}-${month}-${day}`;
}
