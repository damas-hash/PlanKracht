"use client";

import { useState } from "react";
import { sendTrainerEmail } from "@/app/(app)/aanvragen/actions";
import { Button } from "@/components/ui";

export function EmailPanel({
  requestId,
  trainerName,
  subject,
  preview,
  downloadUrl,
  emailConfigured,
}: {
  requestId: string;
  trainerName: string;
  subject: string;
  preview: string;
  downloadUrl: string;
  emailConfigured: boolean;
}) {
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);

  async function send() {
    setPending(true);
    try {
      const result = await sendTrainerEmail(requestId);
      setMessage(result.message);
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="mt-12 max-w-2xl">
      <h2 className="font-serif text-2xl">Uitnodiging</h2>
      <p className="mt-2 text-sm text-muted">Bevestigd bij {trainerName}. Het kalenderbestand heeft elke datum met de juiste tijd en plaats.</p>
      <div className="mt-4 flex flex-wrap gap-3">
        <a href={downloadUrl} className="inline-flex items-center rounded-full bg-accent px-4 py-2 text-sm text-white">
          Download .ics
        </a>
        {emailConfigured ? (
          <Button type="button" variant="secondary" onClick={send} disabled={pending}>
            {pending ? "Bezig met versturen" : "Verstuur e-mail"}
          </Button>
        ) : null}
      </div>
      {!emailConfigured ? (
        <p className="mt-3 text-sm text-muted">
          E-mail versturen staat nog uit. Download de uitnodiging en stuur die zelf.
        </p>
      ) : null}
      {message ? <p className="mt-3 text-sm">{message}</p> : null}
      <div className="mt-6 rounded-2xl border border-line bg-paper p-5">
        <p className="text-sm text-muted">{subject}</p>
        <pre className="mt-3 whitespace-pre-wrap font-sans text-sm leading-relaxed">{preview}</pre>
      </div>
    </section>
  );
}
