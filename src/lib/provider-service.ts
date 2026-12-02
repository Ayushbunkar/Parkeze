import { prisma } from "./db";
import type { AuthenticatedActor } from "./auth-guard";

export async function getActorProviderProfile(actor: AuthenticatedActor) {
  return prisma.providerProfile.findUnique({
    where: { userId: actor.id },
  });
}

export async function getProviderWorkspaceData(actor: AuthenticatedActor) {
  const profile = await prisma.providerProfile.findUnique({
    where: { userId: actor.id },
    include: {
      properties: {
        include: {
          spaces: true,
          pricingRule: true,
          availabilityBlocks: { orderBy: { startAt: "asc" } },
          staff: true,
          bookings: { orderBy: { startTime: "desc" } },
          reviews: { orderBy: { createdAt: "desc" } },
        },
        orderBy: { createdAt: "desc" },
      },
      settlements: { orderBy: { createdAt: "desc" } },
      notifications: { orderBy: { createdAt: "desc" } },
      tickets: { orderBy: { createdAt: "desc" } },
    },
  });

  return profile;
}
