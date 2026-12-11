import Link from "next/link";
import { Button } from "@/components/ui";
import { prisma } from "@/lib/db";
import { parseTags } from "@/lib/tags";

export const dynamic = "force-dynamic";

export default async function TrainersPage() {
  const trainers = await prisma.trainer.findMany({ orderBy: { name: "asc" } });

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-4xl">Trainers</h1>
          <p className="mt-2 max-w-xl text-muted">De mensen die je kunt vragen. Reistijd is een richttijd vanuit hun woonplaats.</p>
        </div>
        <Button href="/trainers/nieuw">Trainer toevoegen</Button>
      </div>
      {trainers.length === 0 ? (
        <p className="mt-12 text-muted">Er staan nog geen trainers.</p>
      ) : (
        <ul className="mt-10 divide-y divide-line rounded-2xl border border-line bg-paper">
          {trainers.map((trainer) => (
            <li key={trainer.id}>
              <Link href={`/trainers/${trainer.id}`} className="block px-5 py-4 hover:bg-bg/60">
                <div className="flex flex-wrap items-baseline justify-between gap-3">
                  <h2 className="font-serif text-2xl">{trainer.name}</h2>
                  <span className="text-sm text-muted">tot {trainer.maxTravelMinutes} min</span>
                </div>
                <p className="mt-1 text-sm text-muted">
                  {trainer.city} · {trainer.phone}
                  {parseTags(trainer.specialties).length ? ` · ${parseTags(trainer.specialties).join(", ")}` : ""}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
