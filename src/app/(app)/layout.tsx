import { Shell } from "@/components/shell";
import { requirePlanner } from "@/lib/auth";
import { ensureSeeded } from "@/lib/seed";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  await ensureSeeded();
  await requirePlanner();
  return <Shell>{children}</Shell>;
}
