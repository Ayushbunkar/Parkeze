import { AdminShell } from "@/components/admin/admin-shell";
import { AdminAnalyticsClient } from "@/components/admin/admin-analytics-client";
import { requirePageRole } from "@/lib/auth-guard";

export default async function AdminAnalyticsPage() {
  const actor = await requirePageRole([
    "SUPER_ADMIN",
    "FINANCE_ADMIN",
    "SUPPORT_AGENT",
  ]);

  const canSchedule = ["SUPER_ADMIN", "FINANCE_ADMIN"].includes(actor.role);

  return (
    <AdminShell user={actor}>
      <AdminAnalyticsClient canSchedule={canSchedule} />
    </AdminShell>
  );
}
