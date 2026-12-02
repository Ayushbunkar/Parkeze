import Link from "next/link";
import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle, PageHeader } from "@/components/ds";
import { requirePageRole } from "@/lib/auth-guard";
import { getProviderWorkspaceData } from "@/lib/provider-service";

export default async function ProviderSettingsPage() {
  const actor = await requirePageRole([
    "PROVIDER_OWNER",
    "PROVIDER_MANAGER",
    "SUPER_ADMIN",
  ]);
  const profile = await getProviderWorkspaceData(actor);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Settings"
        description="Business profile, verification status, and payout preferences."
        breadcrumbs={[
          { label: "Provider", href: "/provider" },
          { label: "Settings" },
        ]}
      />

      <Card variant="elevated">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>{profile?.businessName ?? actor.name}</CardTitle>
            <Badge
              variant={profile?.status === "APPROVED" ? "teal" : "warning"}
              dot
            >
              {profile?.status ?? "NOT_SUBMITTED"}
            </Badge>
          </div>
          <CardDescription>
            {profile?.businessEmail ?? actor.email} · {profile?.phone ?? actor.phone ?? "No phone"}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 text-sm">
          <p className="text-[var(--text-secondary)]">
            Need to update your business verification documents or property address?
          </p>
          <Link href="/onboarding/provider">
            <Button variant="outline">Update Onboarding Details</Button>
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
