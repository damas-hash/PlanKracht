import { TrainerForm } from "@/components/trainer-form";

export const dynamic = "force-dynamic";

export default function NewTrainerPage() {
  return (
    <div className="max-w-3xl">
      <h1 className="font-serif text-4xl">Trainer toevoegen</h1>
      <p className="mt-2 text-muted">Naam, woonplaats en hoe ver iemand bij voorkeur wil reizen.</p>
      <div className="mt-10">
        <TrainerForm />
      </div>
    </div>
  );
}
