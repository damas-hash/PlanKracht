"use client";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  void error;
  return (
    <main className="mx-auto flex min-h-screen max-w-lg flex-col justify-center px-6">
      <h1 className="font-serif text-4xl">Er ging iets mis</h1>
      <p className="mt-3 text-muted">Probeer het nog eens. Blijft het gebeuren, ververs dan de pagina.</p>
      <button type="button" onClick={reset} className="mt-6 w-fit rounded-full bg-accent px-4 py-2 text-sm text-white">
        Opnieuw
      </button>
    </main>
  );
}
