import type { MetadataRoute } from "next";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "https://parkeazy.app";
  const staticRoutes = [
    "",
    "/explore",
    "/list-your-parking",
    "/how-it-works",
    "/solutions/hotels",
    "/solutions/residential",
    "/solutions/businesses",
    "/solutions/parking-owners",
    "/pricing",
    "/cities",
    "/about",
    "/contact",
    "/faq",
    "/help",
    "/legal",
    "/terms",
    "/privacy",
    "/refund-policy",
  ];

  const entries: MetadataRoute.Sitemap = staticRoutes.map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: new Date(),
    changeFrequency: route === "" || route === "/explore" ? "daily" : "weekly",
    priority: route === "" ? 1.0 : route === "/explore" ? 0.9 : 0.7,
  }));

  try {
    const [cities, properties] = await Promise.all([
      prisma.cityConfig.findMany({
        where: { isActive: true },
        select: { slug: true },
      }),
      prisma.parkingProperty.findMany({
        where: { isPublished: true, verificationStatus: "APPROVED" },
        select: { id: true, updatedAt: true },
        take: 200,
      }),
    ]);

    for (const c of cities) {
      entries.push({
        url: `${baseUrl}/cities/${c.slug}`,
        lastModified: new Date(),
        changeFrequency: "weekly",
        priority: 0.8,
      });
    }

    for (const p of properties) {
      entries.push({
        url: `${baseUrl}/customer/properties/${p.id}`,
        lastModified: p.updatedAt,
        changeFrequency: "daily",
        priority: 0.8,
      });
    }
  } catch {
    // Fallback to static routes when DB is offline during build
  }

  return entries;
}
