import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET(request: NextRequest) {
  const q = new URL(request.url).searchParams.get("q")?.trim() || "";
  if (q.length < 2) {
    return NextResponse.json({ data: [] });
  }

  const [cities, properties] = await Promise.all([
    prisma.cityConfig.findMany({
      where: {
        isActive: true,
        OR: [
          { name: { contains: q, mode: "insensitive" } },
          { state: { contains: q, mode: "insensitive" } },
        ],
      },
      take: 4,
    }),
    prisma.parkingProperty.findMany({
      where: {
        isPublished: true,
        verificationStatus: "APPROVED",
        OR: [
          { name: { contains: q, mode: "insensitive" } },
          { addressLine1: { contains: q, mode: "insensitive" } },
          { city: { contains: q, mode: "insensitive" } },
          { postalCode: { contains: q, mode: "insensitive" } },
        ],
      },
      select: {
        id: true,
        name: true,
        addressLine1: true,
        city: true,
        postalCode: true,
        latitude: true,
        longitude: true,
      },
      take: 6,
    }),
  ]);

  const suggestions = [
    ...cities.map((c) => ({
      id: `city-${c.id}`,
      label: `${c.name}, ${c.state}`,
      kind: "CITY",
      lat: Number(c.latitude),
      lng: Number(c.longitude),
    })),
    ...properties.map((p) => ({
      id: `prop-${p.id}`,
      label: `${p.name} — ${p.addressLine1}, ${p.city} ${p.postalCode}`,
      kind: "PROPERTY",
      lat: Number(p.latitude),
      lng: Number(p.longitude),
    })),
  ];

  return NextResponse.json({ data: suggestions });
}
