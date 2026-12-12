import { redirect } from "next/navigation";
import { LoginForm } from "@/components/login-form";
import { currentPlanner } from "@/lib/auth";
import { DEMO_EMAIL, DEMO_PASSWORD } from "@/lib/constants";
import { ensureSeeded } from "@/lib/seed";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  await ensureSeeded();
  const planner = await currentPlanner();
  if (planner) redirect("/aanvragen");

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-6 py-16">
      <p className="font-serif text-4xl tracking-tight">PlanKracht</p>
      <h1 className="mt-6 font-serif text-3xl leading-tight">Een rustige plek voor je planning.</h1>
      <p className="mt-3 text-muted">Je legt trainers en aanvragen naast elkaar. Jij blijft de planner.</p>
      <aside className="mt-8 rounded-2xl border border-dashed border-line bg-paper px-4 py-3 text-center">
        <p className="text-xs text-faint">Demo, om meteen te kijken</p>
        <p className="mt-1 text-sm text-ink">{DEMO_EMAIL}</p>
        <p className="text-sm text-muted">{DEMO_PASSWORD}</p>
      </aside>
      <LoginForm />
    </main>
  );
}
