export interface ServerPriceInput {
  hourlyPrice: number;
  dailyPrice: number;
  overnightPrice?: number;
  additionalHourRate?: number;
  minDurationMinutes?: number;
  gracePeriodMinutes: number;
  overtimeHourlyRate: number;
  durationMinutes: number;
  overtimeMinutes?: number;
  isWeekend?: boolean;
  isPeakHour?: boolean;
  isSpecialEvent?: boolean;
  isOvernight?: boolean;
  platformFeeRate?: number;
  taxRate?: number;
  discountAmount?: number;
  commissionRate?: number;
  timezone?: string;
}

export interface ServerPriceSnapshot {
  hourlyAmount: number;
  dailyAmount: number;
  additionalHoursAmount: number;
  gracePeriodMinutes: number;
  overtimeMinutesBillable: number;
  overtimeAmount: number;
  baseAmount: number;
  platformFee: number;
  taxAmount: number;
  discountAmount: number;
  refundableAmount: number;
  nonRefundableAmount: number;
  finalTotal: number;
  commissionAmount: number;
  providerEarnings: number;
  timezone: string;
  capturedAtUtc: string;
}

const round2 = (n: number) => Math.round(n * 100) / 100;

export function computeOvertimeCharge({
  scheduledEndTime,
  actualCheckOut,
  gracePeriodMinutes,
  overtimeHourlyRate,
}: {
  scheduledEndTime: Date;
  actualCheckOut: Date;
  gracePeriodMinutes: number;
  overtimeHourlyRate: number;
}): { rawOvertimeMinutes: number; billableMinutes: number; overtimeAmount: number } {
  const diffMs = actualCheckOut.getTime() - scheduledEndTime.getTime();
  const rawOvertimeMinutes = Math.max(0, Math.ceil(diffMs / 60000));
  if (rawOvertimeMinutes <= gracePeriodMinutes) {
    return { rawOvertimeMinutes, billableMinutes: 0, overtimeAmount: 0 };
  }
  const billableMinutes = rawOvertimeMinutes - gracePeriodMinutes;
  const overtimeAmount = round2((billableMinutes / 60) * overtimeHourlyRate);
  return { rawOvertimeMinutes, billableMinutes, overtimeAmount };
}

export function calculateServerPriceSnapshot(
  input: ServerPriceInput
): ServerPriceSnapshot {
  const {
    hourlyPrice,
    dailyPrice,
    overnightPrice = 0,
    additionalHourRate = hourlyPrice,
    minDurationMinutes = 15,
    gracePeriodMinutes,
    overtimeHourlyRate,
    durationMinutes,
    overtimeMinutes = 0,
    isWeekend = false,
    isPeakHour = false,
    isSpecialEvent = false,
    isOvernight = false,
    platformFeeRate = 0.05,
    taxRate = 0.08,
    discountAmount = 0,
    commissionRate = 0.15,
    timezone = "Asia/Kolkata",
  } = input;

  const billableDuration = Math.max(minDurationMinutes, durationMinutes);
  const multiplier =
    (isWeekend ? 1.15 : 1) * (isPeakHour ? 1.2 : 1) * (isSpecialEvent ? 1.35 : 1);
  const effectiveHourly = round2(hourlyPrice * multiplier);
  const effectiveAdditional = round2(additionalHourRate * multiplier);

  const totalHours = Math.max(0.25, billableDuration / 60);
  let hourlyAmount = 0;
  let dailyAmount = 0;
  let additionalHoursAmount = 0;

  if (isOvernight && overnightPrice > 0) {
    dailyAmount = round2(overnightPrice * (isSpecialEvent ? 1.35 : 1));
  } else if (dailyPrice > 0 && totalHours >= 24) {
    const fullDays = Math.floor(totalHours / 24);
    const remHours = totalHours % 24;
    dailyAmount = round2(fullDays * dailyPrice * multiplier);
    additionalHoursAmount = round2(
      Math.min(dailyPrice * multiplier, remHours * effectiveAdditional)
    );
  } else if (dailyPrice > 0 && totalHours >= 8) {
    dailyAmount = round2(dailyPrice * multiplier);
  } else {
    hourlyAmount = round2(totalHours * effectiveHourly);
  }

  const billableOvertime = Math.max(0, overtimeMinutes - gracePeriodMinutes);
  const overtimeAmount = round2((billableOvertime / 60) * overtimeHourlyRate);

  const baseAmount = round2(
    hourlyAmount + dailyAmount + additionalHoursAmount
  );
  const subtotalWithOvertime = round2(baseAmount + overtimeAmount);
  const platformFee = round2(subtotalWithOvertime * platformFeeRate);
  const taxAmount = round2((subtotalWithOvertime + platformFee) * taxRate);
  const safeDiscount = Math.min(subtotalWithOvertime, Math.max(0, round2(discountAmount)));
  const finalTotal = round2(
    subtotalWithOvertime + platformFee + taxAmount - safeDiscount
  );

  // Platform fee is non-refundable on cancellation; base + tax - discount is refundable
  const nonRefundableAmount = Math.min(finalTotal, platformFee);
  const refundableAmount = round2(Math.max(0, finalTotal - nonRefundableAmount));

  const commissionAmount = round2(subtotalWithOvertime * commissionRate);
  const providerEarnings = round2(subtotalWithOvertime - commissionAmount);

  return {
    hourlyAmount,
    dailyAmount,
    additionalHoursAmount,
    gracePeriodMinutes,
    overtimeMinutesBillable: billableOvertime,
    overtimeAmount,
    baseAmount,
    platformFee,
    taxAmount,
    discountAmount: safeDiscount,
    refundableAmount,
    nonRefundableAmount,
    finalTotal,
    commissionAmount,
    providerEarnings,
    timezone,
    capturedAtUtc: new Date().toISOString(),
  };
}

export function formatInPropertyTimezone(
  date: Date | string,
  timezone = "Asia/Kolkata"
): string {
  const d = typeof date === "string" ? new Date(date) : date;
  try {
    return new Intl.DateTimeFormat("en-US", {
      timeZone: timezone,
      dateStyle: "medium",
      timeStyle: "short",
    }).format(d);
  } catch {
    return d.toISOString();
  }
}
