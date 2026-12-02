import { Bell } from "lucide-react";
import { Badge, Card, CardContent, EmptyState, PageHeader } from "@/components/ds";
import { requirePageRole } from "@/lib/auth-guard";
import { getProviderWorkspaceData } from "@/lib/provider-service";

export default async function ProviderNotificationsPage() {
  const actor = await requirePageRole([
    "PROVIDER_OWNER",
    "PROVIDER_MANAGER",
    "SUPER_ADMIN",
  ]);
  const profile = await getProviderWorkspaceData(actor);
  const notifications = profile?.notifications ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Notifications"
        description="Verification updates, capacity alerts, and booking notifications."
        breadcrumbs={[
          { label: "Provider", href: "/provider" },
          { label: "Notifications" },
        ]}
      />

      {notifications.length === 0 ? (
        <EmptyState
          icon={<Bell className="h-6 w-6" />}
          title="No notifications"
          description="You are all caught up on operational alerts."
        />
      ) : (
        <div className="space-y-3">
          {notifications.map((n) => (
            <Card key={n.id}>
              <CardContent className="pt-5 flex items-start justify-between gap-4">
                <div>
                  <p className="font-semibold text-sm">{n.title}</p>
                  <p className="mt-1 text-xs text-[var(--text-muted)]">{n.message}</p>
                </div>
                <Badge variant={n.isRead ? "outline" : "teal"}>
                  {n.isRead ? "Read" : "Unread"}
                </Badge>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
