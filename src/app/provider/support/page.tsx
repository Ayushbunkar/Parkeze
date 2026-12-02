import { requirePageRole } from "@/lib/auth-guard";
import { getProviderWorkspaceData } from "@/lib/provider-service";
import {
  SupportClient,
  type TicketRecord,
} from "@/components/provider/support-client";

export default async function ProviderSupportPage() {
  const actor = await requirePageRole([
    "PROVIDER_OWNER",
    "PROVIDER_MANAGER",
    "SUPER_ADMIN",
  ]);
  const profile = await getProviderWorkspaceData(actor);

  const initialTickets: TicketRecord[] = (profile?.tickets ?? []).map((t) => ({
    id: t.id,
    subject: t.subject,
    message: t.message,
    status: t.status,
    createdAt: t.createdAt.toISOString(),
  }));

  return <SupportClient initialTickets={initialTickets} />;
}
