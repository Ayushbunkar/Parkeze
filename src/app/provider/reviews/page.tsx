import { Star } from "lucide-react";
import { Badge, Card, CardContent, EmptyState, PageHeader } from "@/components/ds";
import { requirePageRole } from "@/lib/auth-guard";
import { getProviderWorkspaceData } from "@/lib/provider-service";

export default async function ProviderReviewsPage() {
  const actor = await requirePageRole([
    "PROVIDER_OWNER",
    "PROVIDER_MANAGER",
    "SUPER_ADMIN",
  ]);
  const profile = await getProviderWorkspaceData(actor);
  const reviews = (profile?.properties ?? []).flatMap((p) =>
    p.reviews.map((r) => ({ ...r, propertyName: p.name }))
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reviews"
        description="Driver ratings and feedback across your parking properties."
        breadcrumbs={[
          { label: "Provider", href: "/provider" },
          { label: "Reviews" },
        ]}
      />

      {reviews.length === 0 ? (
        <EmptyState
          icon={<Star className="h-6 w-6" />}
          title="No reviews yet"
          description="Driver ratings will appear here after completed parking sessions."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {reviews.map((r) => (
            <Card key={r.id}>
              <CardContent className="pt-5 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-sm">{r.customerName}</span>
                  <Badge variant="teal">{r.rating} / 5 ★</Badge>
                </div>
                <p className="text-xs text-[var(--text-muted)]">{r.propertyName}</p>
                <p className="text-sm text-[var(--text-secondary)]">{r.comment}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
