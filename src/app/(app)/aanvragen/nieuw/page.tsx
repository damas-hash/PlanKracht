import { RequestForm } from "@/components/request-form";

export const dynamic = "force-dynamic";

export default function NewRequestPage() {
  return (
    <div className="max-w-3xl">
      <h1 className="font-serif text-4xl">Nieuwe aanvraag</h1>
      <p className="mt-2 text-muted">Eén datum of een reeks. Per datum kun je een andere plaats invullen.</p>
      <div className="mt-10">
        <RequestForm />
      </div>
    </div>
  );
}
