import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getServerActor } from "@/lib/auth-guard";
import { haversineDistanceKm } from "@/lib/search-engine";
import {
  buildEntranceDirectionsUrl,
  rankParkingResults,
} from "@/lib/smart-ranking";

export async function GET(request: NextRequest) {
  try {
    const sp = new URL(request.url).searchParams;
    const q = sp.get("q")?.trim().toLowerCase() || "";
    const lat = sp.get("lat") ? Number(sp.get("lat")) : null;
    const lng = sp.get("lng") ? Number(sp.get("lng")) : null;
    const radiusKm = sp.get("radiusKm") ? Number(sp.get("radiusKm")) : null;
    const minPrice = sp.get("minPrice") ? Number(sp.get("minPrice")) : null;
    const maxPrice = sp.get("maxPrice") ? Number(sp.get("maxPrice")) : null;
    const covered = sp.get("covered") === "true";
    const openAir = sp.get("openAir") === "true";
    const vehicleType = sp.get("vehicleType")?.trim() || "";
    const availableNow = sp.get("availableNow") === "true";
    const overnight = sp.get("overnight") === "true";
    const evCharging = sp.get("evCharging") === "true";
    const accessible = sp.get("accessible") === "true";
    const security = sp.get("security") === "true";
    const minRating = sp.get("minRating") ? Number(sp.get("minRating")) : null;

    if (q.length >= 2) {
      const actor = await getServerActor().catch(() => null);
      if (actor) {
        await prisma.recentSearch
          .create({
            data: {
              userId: actor.id,
              query: q,
              latitude: lat ?? undefined,
              longitude: lng ?? undefined,
            },
          })
          .catch(() => {});
      }
    }

    const startParam = sp.get("startTime");
    const durationMin = sp.get("duration") ? Number(sp.get("duration")) : 120;
    const startTime = startParam ? new Date(startParam) : new Date();
    const endTime = new Date(startTime.getTime() + durationMin * 60 * 1000);

    const properties = await prisma.parkingProperty.findMany({
      where: {
        isPublished: true,
        verificationStatus: "APPROVED",
      },
      include: {
        pricingRule: true,
        spaces: { where: { isActive: true } },
        availabilityBlocks: {
          where: {
            startAt: { lt: endTime },
            endAt: { gt: startTime },
          },
        },
        bookings: {
          where: {
            status: {
              in: [
                "TEMPORARILY_HELD",
                "PAYMENT_PENDING",
                "CONFIRMED",
                "CHECKED_IN",
              ],
            },
            startTime: { lt: endTime },
            endTime: { gt: startTime },
          },
          select: { id: true, spaceId: true },
        },
        reviews: { select: { rating: true } },
      },
    });

    const results = properties
      .map((p) => {
        const hourlyPrice = Number(p.pricingRule?.hourlyPrice ?? 0);
        const dailyPrice = Number(p.pricingRule?.dailyPrice ?? 0);
        const overnightPrice = Number(p.pricingRule?.overnightPrice ?? 0);

        const propertyClosure = p.availabilityBlocks.some(
          (b) =>
            b.spaceId === null &&
            (b.blockType === "TEMPORARY_CLOSURE" ||
              b.blockType === "HOLIDAY" ||
              b.blockType === "TIME_RANGE_BLOCK")
        );

        const blockedSpaceIds = new Set(
          p.availabilityBlocks
            .map((b) => b.spaceId)
            .filter((id): id is string => Boolean(id))
        );
        const bookedSpaceIds = new Set(
          p.bookings
            .map((b) => b.spaceId)
            .filter((id): id is string => Boolean(id))
        );

        const availableSpaces = propertyClosure
          ? []
          : p.spaces.filter(
              (s) =>
                s.currentState === "AVAILABLE" &&
                !blockedSpaceIds.has(s.id) &&
                !bookedSpaceIds.has(s.id)
            );

        const availableCapacity = propertyClosure
          ? 0
          : Math.min(
              p.marketplaceAllocatedCapacity,
              Math.max(
                0,
                availableSpaces.length > 0
                  ? availableSpaces.length
                  : p.marketplaceAllocatedCapacity - p.bookings.length
              )
            );

        const distanceKm =
          lat !== null && lng !== null
            ? haversineDistanceKm(
                lat,
                lng,
                Number(p.latitude),
                Number(p.longitude)
              )
            : null;

        const ratingAvg =
          p.reviews.length > 0
            ? Math.round(
                (p.reviews.reduce((s, r) => s + r.rating, 0) /
                  p.reviews.length) *
                  10
              ) / 10
            : null;

        const hasCovered = p.spaces.some((s) => s.isCovered);
        const hasOpen = p.spaces.some((s) => !s.isCovered);
        const hasEv =
          p.spaces.some((s) => s.category === "EV_CHARGING") ||
          p.amenities.some((a) => a.toLowerCase().includes("ev"));
        const hasAccessible =
          p.spaces.some((s) => s.category === "ACCESSIBLE" || s.isAccessible) ||
          p.amenities.some((a) => a.toLowerCase().includes("accessible"));
        const hasSecurity = p.amenities.some(
          (a) =>
            a.toLowerCase().includes("cctv") ||
            a.toLowerCase().includes("security") ||
            a.toLowerCase().includes("guard")
        );

        const entranceLat = Number(p.entranceLat ?? p.latitude);
        const entranceLng = Number(p.entranceLng ?? p.longitude);

        return {
          id: p.id,
          name: p.name,
          category: p.category,
          addressLine1: p.addressLine1,
          city: p.city,
          state: p.state,
          postalCode: p.postalCode,
          latitude: Number(p.latitude),
          longitude: Number(p.longitude),
          entranceLat,
          entranceLng,
          entranceLabel: p.entranceLabel,
          directionsUrl: buildEntranceDirectionsUrl(entranceLat, entranceLng),
          verificationStatus: p.verificationStatus,
          lastAvailabilityUpdatedAt: p.lastAvailabilityUpdatedAt,
          photos: p.photos,
          amenities: p.amenities,
          openingHours: p.openingHours,
          hourlyPrice,
          dailyPrice,
          overnightPrice,
          availableCapacity,
          totalCapacity: p.marketplaceAllocatedCapacity,
          distanceKm,
          ratingAvg,
          reviewCount: p.reviews.length,
          hasCovered,
          hasOpen,
          hasEv,
          hasAccessible,
          hasSecurity,
          supportedCategories: Array.from(
            new Set(p.spaces.map((s) => s.category))
          ),
        };
      })
      .filter((item) => {
        if (
          q &&
          !item.name.toLowerCase().includes(q) &&
          !item.city.toLowerCase().includes(q) &&
          !item.state.toLowerCase().includes(q) &&
          !item.postalCode.toLowerCase().includes(q) &&
          !item.addressLine1.toLowerCase().includes(q)
        ) {
          return false;
        }
        if (radiusKm !== null && item.distanceKm !== null && item.distanceKm > radiusKm) {
          return false;
        }
        if (minPrice !== null && item.hourlyPrice < minPrice) return false;
        if (maxPrice !== null && item.hourlyPrice > maxPrice) return false;
        if (covered && !item.hasCovered) return false;
        if (openAir && !item.hasOpen) return false;
        if (
          vehicleType &&
          item.supportedCategories.length > 0 &&
          !item.supportedCategories.includes(vehicleType as never)
        ) {
          return false;
        }
        if (availableNow && item.availableCapacity <= 0) return false;
        if (overnight && item.overnightPrice <= 0) return false;
        if (evCharging && !item.hasEv) return false;
        if (accessible && !item.hasAccessible) return false;
        if (security && !item.hasSecurity) return false;
        if (minRating !== null && (item.ratingAvg ?? 0) < minRating) return false;
        return true;
      });

    const ranked = rankParkingResults(results);

    return NextResponse.json({ data: ranked });
  } catch (err) {
    console.error("[customer/search]", err);
    return NextResponse.json(
      { error: { code: "SEARCH_FAILED", message: "Unable to search parking." } },
      { status: 500 }
    );
  }
}
