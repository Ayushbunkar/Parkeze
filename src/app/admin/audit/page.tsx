import { FileSearch } from "lucide-react";
import { Badge, Card, CardContent, EmptyState, PageHeader } from "@/components/ds";
import { AdminShell } from "@/components/admin/admin-shell";
import { requirePageRole } from "@/lib/auth-guard";
import { prisma } from "@/lib/db";

export default async function AdminAuditLogsPage() {
  const actor = await requirePageRole(["SUPER_ADMIN", "FINANCE_ADMIN"]);

  const logs = await prisma.auditLog.findMany({
    include: { actor: { select: { name: true, email: true, role: true } } },
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  return (
    <AdminShell user={actor}>
      <div className="space-y-6">
        <PageHeader
          title="Audit Logs"
          description="Immutable trail of sensitive administrative, verification, and account actions."
          breadcrumbs={[
            { label: "Admin", href: "/admin" },
            { label: "Audit Logs" },
          ]}
        />

        {logs.length === 0 ? (
          <EmptyState
            icon={<FileSearch className="h-6 w-6" />}
            title="No audit events yet"
            description="Sensitive actions will be recorded here automatically."
          />
        ) : (
          <div className="space-y-2.5">
            {logs.map((l) => (
              <Card key={l.id}>
                <CardContent className="pt-4 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div>
                    <Badge variant="primary">{l.action}</Badge>
                    <span className="ml-2 font-medium text-[var(--text-primary)]">
                      {l.actor.name} ({l.actor.role})
                    </span>
                    <span className="ml-2 text-[var(--text-muted)]">
                      → {l.targetType}:{l.targetId}
                    </span>
                  </div>
                  <span className="text-[var(--text-muted)]">
                    {l.createdAt.toLocaleString()}
                  </span>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </AdminShell>
  );
}
