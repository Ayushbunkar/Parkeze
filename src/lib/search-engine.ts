export function haversineDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 100) / 100;
}

export interface BookingQuoteInput {
  hourlyPrice: number;
  dailyPrice?: number;
  durationMinutes: number;
  platformFeeRate?: number; // e.g. 0.05 = 5%
  taxRate?: number; // e.g. 0.08 = 8%
  discountAmount?: number;
}

export interface BookingQuote {
  baseAmount: number;
  platformFee: number;
  taxAmount: number;
  discountAmount: number;
  finalTotal: number;
}

export function calculateBookingQuote({
  hourlyPrice,
  dailyPrice,
  durationMinutes,
  platformFeeRate = 0.05,
  taxRate = 0.08,
  discountAmount = 0,
}: BookingQuoteInput): BookingQuote {
  const hours = Math.max(0.5, durationMinutes / 60);
  let rawBase = hourlyPrice * hours;
  if (dailyPrice && dailyPrice > 0 && hours >= 8) {
    const days = Math.floor(hours / 24);
    const remHours = hours % 24;
    rawBase = days * dailyPrice + Math.min(dailyPrice, remHours * hourlyPrice);
  }

  const baseAmount = Math.round(rawBase * 100) / 100;
  const platformFee = Math.round(baseAmount * platformFeeRate * 100) / 100;
  const taxAmount = Math.round((baseAmount + platformFee) * taxRate * 100) / 100;
  const safeDiscount = Math.min(
    baseAmount,
    Math.max(0, Math.round(discountAmount * 100) / 100)
  );
  const finalTotal =
    Math.round((baseAmount + platformFee + taxAmount - safeDiscount) * 100) /
    100;

  return {
    baseAmount,
    platformFee,
    taxAmount,
    discountAmount: safeDiscount,
    finalTotal,
  };
}
