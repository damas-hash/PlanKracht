"use client";

import { useActionState } from "react";
import { saveTrainer } from "@/app/(app)/trainers/actions";
import { Button, Field, controlClass } from "@/components/ui";

export function TrainerForm({
  trainer,
}: {
  trainer?: {
    id: string;
    name: string;
    email: string;
    phone: string;
    city: string;
    maxTravelMinutes: number;
    specialties: string;
    icsUrl: string;
  };
}) {
  const [state, action, pending] = useActionState(saveTrainer, { error: "" });

  return (
    <form action={action} className="space-y-6">
      {trainer ? <input type="hidden" name="id" value={trainer.id} /> : null}
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Naam">
          <input className={controlClass} name="name" defaultValue={trainer?.name} required />
        </Field>
        <Field label="E-mail">
          <input className={controlClass} name="email" type="email" defaultValue={trainer?.email} required />
        </Field>
        <Field label="Telefoon of WhatsApp">
          <input className={controlClass} name="phone" defaultValue={trainer?.phone} required />
        </Field>
        <Field label="Woonplaats" hint="Plaatsnaam of een postcode van vier cijfers.">
          <input className={controlClass} name="city" defaultValue={trainer?.city} required />
        </Field>
        <Field
          label="Voorkeur max reistijd"
          hint="Richttijd vanuit de woonplaats, in minuten. Een freelancer kan die dag ook vanaf een andere opdracht komen."
        >
          <input
            className={controlClass}
            name="maxTravelMinutes"
            type="number"
            min={0}
            max={300}
            step={5}
            defaultValue={trainer?.maxTravelMinutes ?? 60}
            required
          />
        </Field>
        <Field label="Specialisaties" hint="Scheid ze met een komma.">
          <input className={controlClass} name="specialties" defaultValue={trainer?.specialties} placeholder="feedback, communicatie" />
        </Field>
      </div>
      <Field
        label="ICS-agendalink"
        hint="Bijvoorbeeld de Outlook-feed alleen bezet. We lezen alleen begin en einde. Onderwerpen uit de agenda komen niet binnen. Koppelen met Google via OAuth volgt later."
      >
        <input
          className={controlClass}
          name="icsUrl"
          defaultValue={trainer?.icsUrl}
          placeholder="https://"
          inputMode="url"
        />
      </Field>
      {state.error ? <p className="text-sm text-busy">{state.error}</p> : null}
      <div className="flex items-center gap-4">
        <Button type="submit" disabled={pending}>
          {pending ? "Opslaan" : "Opslaan"}
        </Button>
        <Button href="/trainers" variant="ghost">
          Terug
        </Button>
      </div>
    </form>
  );
}
