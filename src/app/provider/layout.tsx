import * as React from "react";
import { requirePageRole } from "@/lib/auth-guard";
import { getActorProviderProfile } from "@/lib/provider-service";
import { prisma } from "@/lib/db";
import { ProviderShell } from "@/components/provider/provider-shell";

export default async function ProviderLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const actor = await requirePageRole([
    "PROVIDER_OWNER",
    "PROVIDER_MANAGER",
    "SUPER_ADMIN",
  ]);
  const profile = await getActorProviderProfile(actor);
  const properties = profile
    ? await prisma.parkingProperty.findMany({
        where: { providerId: profile.id },
        select: { id: true, name: true, city: true },
        orderBy: { name: "asc" },
      })
    : [];

  return (
    <ProviderShell user={actor} properties={properties}>
      {children}
    </ProviderShell>
  );
}
