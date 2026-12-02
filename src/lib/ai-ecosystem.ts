export interface CandidateParkingProperty {
  id: string;
  name: string;
  city: string;
  distanceKm: number;
  hourlyPrice: number;
  availableSpaces: number;
  isApproved: boolean;
  acceptedVehicleTypes: string[];
  averageRating?: number | null;
}

export function recommendParkingOptions({
  candidates,
  radiusKm,
  durationMinutes,
  vehicleType,
  preferredPropertyIds = [],
  limit = 5,
}: {
  candidates: CandidateParkingProperty[];
  radiusKm: number;
  durationMinutes: number;
  vehicleType: string;
  preferredPropertyIds?: string[];
  limit?: number;
}) {
  const durationHours = Math.max(0.5, durationMinutes / 60);
  const preferredSet = new Set(preferredPropertyIds);

  // Never recommend unapproved properties or unavailable spaces
  const eligible = candidates.filter(
    (c) =>
      c.isApproved &&
      c.availableSpaces > 0 &&
      c.distanceKm <= radiusKm &&
      (c.acceptedVehicleTypes.length === 0 ||
        c.acceptedVehicleTypes.includes(vehicleType))
  );

  return eligible
    .map((c) => {
      const estimatedTotalPrice = Math.round(c.hourlyPrice * durationHours * 100) / 100;
      const distanceScore = Math.max(0, 40 - c.distanceKm * 5);
      const priceScore = Math.max(0, 30 - estimatedTotalPrice * 0.4);
      const preferenceBonus = preferredSet.has(c.id) ? 20 : 0;
      const ratingBonus = (c.averageRating ?? 4.0) * 2;
      const score =
        Math.round((distanceScore + priceScore + preferenceBonus + ratingBonus) * 100) /
        100;

      return {
        propertyId: c.id,
        name: c.name,
        city: c.city,
        distanceKm: c.distanceKm,
        availableSpaces: c.availableSpaces,
        estimatedTotalPrice,
        score,
        reasons: [
          `${c.availableSpaces} space(s) verified available`,
          `${c.distanceKm.toFixed(1)} km from destination`,
          ...(preferredSet.has(c.id) ? ["Matches your past parking preference"] : []),
        ],
      };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}

export function suggestProviderHourlyRate({
  currentHourly,
  minAllowed,
  maxAllowed,
  occupancyPercent,
  isWeekend,
  isPeakHour,
  localDemandIndex = 1.0,
}: {
  currentHourly: number;
  minAllowed: number;
  maxAllowed: number;
  occupancyPercent: number;
  isWeekend: boolean;
  isPeakHour: boolean;
  localDemandIndex?: number;
}): {
  suggestedHourly: number;
  requiresProviderApproval: true;
  rationale: string;
} {
  let factor = 1.0;
  const reasons: string[] = [];

  if (occupancyPercent >= 80) {
    factor += 0.15;
    reasons.push(`high occupancy (${occupancyPercent}%)`);
  } else if (occupancyPercent <= 25) {
    factor -= 0.12;
    reasons.push(`low occupancy (${occupancyPercent}%)`);
  }

  if (isWeekend) {
    factor += 0.1;
    reasons.push("weekend demand");
  }
  if (isPeakHour) {
    factor += 0.1;
    reasons.push("peak-hour window");
  }
  if (localDemandIndex > 1.1) {
    factor += 0.05;
    reasons.push("elevated local search demand");
  }

  const rawSuggested = Math.round(currentHourly * factor * 100) / 100;
  const clamped = Math.max(minAllowed, Math.min(maxAllowed, rawSuggested));

  return {
    suggestedHourly: Math.round(clamped * 100) / 100,
    requiresProviderApproval: true,
    rationale:
      reasons.length > 0
        ? `Suggested based on ${reasons.join(", ")} within provider bounds [$${minAllowed}, $${maxAllowed}].`
        : `Maintained near current rate within provider bounds [$${minAllowed}, $${maxAllowed}].`,
  };
}

export interface AssistantBookingContext {
  bookingCode: string;
  status: string;
  paymentStatus: string;
  propertyName: string;
  address: string;
  startTime: string;
  endTime: string;
  cancellationPolicy: string;
}

export function answerSupportQuestion({
  question,
  booking,
}: {
  question: string;
  booking?: AssistantBookingContext | null;
}): { topic: string; answer: string } {
  const q = question.toLowerCase();

  if (q.includes("cancel") || q.includes("refund")) {
    return {
      topic: "CANCELLATION_POLICY",
      answer: booking
        ? `Booking ${booking.bookingCode} is subject to the property policy: ${booking.cancellationPolicy}. You can cancel from your active booking screen; eligible refunds are processed back to your original payment method.`
        : "Cancellations are governed by the property's cancellation policy shown at checkout. Eligible refunds are automatically initiated to your original payment method.",
    };
  }

  if (q.includes("pay") || q.includes("receipt") || q.includes("invoice")) {
    return {
      topic: "PAYMENT_STATUS",
      answer: booking
        ? `Payment status for booking ${booking.bookingCode} is currently ${booking.paymentStatus}.`
        : "Select a booking to inspect its verified Razorpay payment status and digital invoice.",
    };
  }

  if (q.includes("direction") || q.includes("where") || q.includes("address")) {
    return {
      topic: "PROPERTY_DIRECTIONS",
      answer: booking
        ? `${booking.propertyName} is located at ${booking.address}. Use the Directions link on your active pass for turn-by-turn navigation to the parking entrance.`
        : "Open your confirmed booking pass to view entrance coordinates and turn-by-turn directions.",
    };
  }

  if (q.includes("extend") || q.includes("overtime") || q.includes("longer")) {
    return {
      topic: "BOOKING_EXTENSION",
      answer: booking
        ? `You can request an extension for booking ${booking.bookingCode} (scheduled end: ${booking.endTime}) from your booking details page if the space remains available.`
        : "Active bookings can be extended directly from the booking pass whenever subsequent capacity is available.",
    };
  }

  return {
    topic: "BOOKING_STATUS",
    answer: booking
      ? `Booking ${booking.bookingCode} at ${booking.propertyName} is currently ${booking.status} (${booking.startTime} to ${booking.endTime}).`
      : "I can help with booking status, payment status, cancellation rules, property directions, and booking extensions. Please select a booking or ask a specific question.",
  };
}
