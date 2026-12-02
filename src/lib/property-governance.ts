import type { ProviderStatus } from "./rbac";

export const PROPERTY_STATUSES = [
  "DRAFT",
  "PENDING_APPROVAL",
  "APPROVED",
  "REJECTED",
  "PAUSED",
  "SUSPENDED",
  "ARCHIVED",
] as const;

export type PropertyStatus = (typeof PROPERTY_STATUSES)[number];

export function canPublishProperty({
  providerStatus,
  propertyStatus,
}: {
  providerStatus?: ProviderStatus | null;
  propertyStatus: PropertyStatus;
}): boolean {
  return providerStatus === "APPROVED" && propertyStatus === "APPROVED";
}
