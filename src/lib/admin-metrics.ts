export interface AdminOverviewInput {
  totalCustomers: number;
  activeCustomers: number;
  totalProviders: number;
  approvedProperties: number;
  pendingApprovals: number;
  totalListedCapacity: number;
  activeParkingListings: number;
  todaysBookings: number;
  monthlyBookings: number;
  grossBookingValue: number;
  platformRevenue: number;
  cancelledBookings: number;
  refundedBookings: number;
  totalBookings: number;
  occupiedSpaces: number;
  allocatedSpaces: number;
}

export interface AdminPlatformOverview extends AdminOverviewInput {
  cancellationRatePercent: number;
  refundRatePercent: number;
  providerUtilizationPercent: number;
}

export function computeAdminPlatformOverview(
  input: AdminOverviewInput
): AdminPlatformOverview {
  const cancellationRatePercent =
    input.totalBookings > 0
      ? Math.round((input.cancelledBookings / input.totalBookings) * 1000) / 10
      : 0;
  const refundRatePercent =
    input.totalBookings > 0
      ? Math.round((input.refundedBookings / input.totalBookings) * 1000) / 10
      : 0;
  const providerUtilizationPercent =
    input.allocatedSpaces > 0
      ? Math.min(
          100,
          Math.round((input.occupiedSpaces / input.allocatedSpaces) * 1000) / 10
        )
      : 0;

  return {
    ...input,
    cancellationRatePercent,
    refundRatePercent,
    providerUtilizationPercent,
  };
}
