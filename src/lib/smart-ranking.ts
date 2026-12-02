export interface RankableProperty {
  id: string;
  availableCapacity: number;
  distanceKm: number | null;
  hourlyPrice: number;
  ratingAvg: number | null;
  verificationStatus: string;
  lastAvailabilityUpdatedAt: Date;
  isPromoted?: boolean;
  promotedReason?: string;
}

export function isAvailabilityFresh(
  lastUpdated: Date,
  now = new Date(),
  maxStaleHours = 24
): boolean {
  const diffHours = (now.getTime() - lastUpdated.getTime()) / (1000 * 60 * 60);
  return diffHours <= maxStaleHours;
}

export function computeSmartScore(
  item: RankableProperty,
  now = new Date()
): number {
  let score = 0;

  // 1. Actual availability & freshness
  if (item.availableCapacity > 0) score += 50;
  if (isAvailabilityFresh(item.lastAvailabilityUpdatedAt, now)) score += 15;

  // 2. Provider/Property verification
  if (item.verificationStatus === "APPROVED") score += 20;

  // 3. Distance (closer is better)
  if (item.distanceKm !== null) {
    score += Math.max(0, 25 - item.distanceKm * 1.5);
  }

  // 4. Price competitiveness
  score += Math.max(0, 15 - item.hourlyPrice);

  // 5. User rating
  if (item.ratingAvg !== null) {
    score += item.ratingAvg * 3;
  }

  return Math.round(score * 100) / 100;
}

export function rankParkingResults<T extends RankableProperty>(
  items: T[],
  now = new Date()
): (T & { smartScore: number; isFreshAvailability: boolean })[] {
  return items
    .map((item) => ({
      ...item,
      smartScore: computeSmartScore(item, now),
      isFreshAvailability: isAvailabilityFresh(
        item.lastAvailabilityUpdatedAt,
        now
      ),
    }))
    .sort((a, b) => b.smartScore - a.smartScore);
}

export function buildEntranceDirectionsUrl(
  entranceLat: number,
  entranceLng: number
): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${entranceLat},${entranceLng}`;
}
