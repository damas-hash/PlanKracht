import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-screen max-w-lg flex-col justify-center px-6">
      <h1 className="font-serif text-4xl">Deze pagina bestaat niet</h1>
      <p className="mt-3 text-muted">De link klopt niet, of de pagina is weg.</p>
      <Link href="/aanvragen" className="mt-6 text-sm text-accent">
        Naar aanvragen
      </Link>
    </main>
  );
}
