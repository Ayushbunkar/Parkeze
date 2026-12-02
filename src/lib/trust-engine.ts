import { prisma } from "@/lib/db";

export interface ProviderTrustInput {
  verificationStatus: string;
  approvedPropertiesCount: number;
  totalPropertiesCount: number;
  averageRating: number | null;
  verifiedReviewsCount: number;
  availabilityMismatchCount: number;
  openDisputesCount: number;
  incidentCount: number;
}

export interface ProviderTrustResult {
  trustScore: number;
  tier: "PLATINUM" | "VERIFIED" | "STANDARD" | "WATCHLIST";
  mismatchRiskLevel: "LOW" | "MEDIUM" | "HIGH";
  shouldAutoFlag: boolean;
  reasons: string[];
}

export function computeProviderTrustIndicators(
  input: ProviderTrustInput
): ProviderTrustResult {
  let score = 60;
  const reasons: string[] = [];

  if (input.verificationStatus === "APPROVED") {
    score += 20;
  } else {
    score -= 20;
    reasons.push(`Provider status is ${input.verificationStatus}`);
  }

  if (input.approvedPropertiesCount > 0) {
    score += 5;
  }

  if (input.averageRating !== null && input.verifiedReviewsCount > 0) {
    if (input.averageRating >= 4.5) score += 15;
    else if (input.averageRating >= 4.0) score += 8;
    else if (input.averageRating < 3.2) {
      score -= 15;
      reasons.push(`Low average rating (${input.averageRating.toFixed(1)})`);
    }
  }

  if (input.availabilityMismatchCount > 0) {
    const penalty = Math.min(30, input.availabilityMismatchCount * 8);
    score -= penalty;
    reasons.push(`${input.availabilityMismatchCount} availability mismatch alert(s)`);
  }

  if (input.openDisputesCount > 0) {
    const penalty = Math.min(25, input.openDisputesCount * 10);
    score -= penalty;
    reasons.push(`${input.openDisputesCount} open dispute(s)`);
  }

  if (input.incidentCount > 0) {
    score -= Math.min(15, input.incidentCount * 5);
  }

  const trustScore = Math.max(0, Math.min(100, Math.round(score)));

  const mismatchRiskLevel: ProviderTrustResult["mismatchRiskLevel"] =
    input.availabilityMismatchCount >= 3
      ? "HIGH"
      : input.availabilityMismatchCount >= 1
        ? "MEDIUM"
        : "LOW";

  const shouldAutoFlag =
    mismatchRiskLevel === "HIGH" || input.openDisputesCount >= 3 || trustScore < 40;

  const tier: ProviderTrustResult["tier"] = shouldAutoFlag
    ? "WATCHLIST"
    : trustScore >= 90 && input.verificationStatus === "APPROVED"
      ? "PLATINUM"
      : trustScore >= 75 && input.verificationStatus === "APPROVED"
        ? "VERIFIED"
        : "STANDARD";

  return {
    trustScore,
    tier,
    mismatchRiskLevel,
    shouldAutoFlag,
    reasons,
  };
}

export async function getProviderTrustProfile(providerId: string) {
  const provider = await prisma.providerProfile.findUnique({
    where: { id: providerId },
    include: {
      properties: {
        select: { id: true, status: true },
      },
    },
  });

  if (!provider) return null;

  const propertyIds = provider.properties.map((p) => p.id);
  const approvedPropertiesCount = provider.properties.filter(
    (p) => p.status === "APPROVED"
  ).length;

  const [reviewAgg, mismatchCount, openDisputesCount, incidentCount] = await Promise.all([
    propertyIds.length > 0
      ? prisma.propertyReview.aggregate({
          where: { propertyId: { in: propertyIds }, moderationStatus: "APPROVED" },
          _avg: { rating: true },
          _count: { id: true },
        })
      : Promise.resolve({ _avg: { rating: null }, _count: { id: 0 } }),
    propertyIds.length > 0
      ? prisma.inventoryDiscrepancyAlert.count({
          where: { propertyId: { in: propertyIds } },
        })
      : Promise.resolve(0),
    propertyIds.length > 0
      ? prisma.disputeCase.count({
          where: { propertyId: { in: propertyIds }, status: { in: ["OPEN", "UNDER_REVIEW"] } },
        })
      : Promise.resolve(0),
    propertyIds.length > 0
      ? prisma.incidentReport.count({
          where: { propertyId: { in: propertyIds } },
        })
      : Promise.resolve(0),
  ]);

  const indicators = computeProviderTrustIndicators({
    verificationStatus: provider.status,
    approvedPropertiesCount,
    totalPropertiesCount: provider.properties.length,
    averageRating: reviewAgg._avg.rating,
    verifiedReviewsCount: reviewAgg._count.id,
    availabilityMismatchCount: mismatchCount,
    openDisputesCount,
    incidentCount,
  });

  return {
    providerId: provider.id,
    businessName: provider.businessName,
    verificationStatus: provider.status,
    approvedPropertiesCount,
    totalPropertiesCount: provider.properties.length,
    averageRating: reviewAgg._avg.rating,
    verifiedReviewsCount: reviewAgg._count.id,
    availabilityMismatchCount: mismatchCount,
    openDisputesCount,
    incidentCount,
    ...indicators,
  };
}
