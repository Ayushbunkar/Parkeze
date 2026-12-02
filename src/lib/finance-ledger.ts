export interface FinanceLedgerItem {
  entryType:
    | "BOOKING_GROSS"
    | "PLATFORM_COMMISSION"
    | "PROVIDER_SHARE"
    | "PAYMENT_GATEWAY_FEE"
    | "REFUND_DEBIT"
    | "SETTLEMENT_PAYOUT";
  amount: number;
}

export interface SettlementItem {
  netAmount: number;
  status: "PENDING" | "PROCESSING" | "PAID";
}

export interface FinanceSummary {
  grossBookingValue: number;
  platformCommission: number;
  providerShare: number;
  refunds: number;
  paymentFees: number;
  pendingSettlements: number;
  completedSettlements: number;
}

const r2 = (n: number) => Math.round(n * 100) / 100;

export function computeFinanceSummary({
  ledgerEntries,
  settlements,
}: {
  ledgerEntries: FinanceLedgerItem[];
  settlements: SettlementItem[];
}): FinanceSummary {
  let grossBookingValue = 0;
  let platformCommission = 0;
  let providerShare = 0;
  let refunds = 0;
  let paymentFees = 0;

  for (const e of ledgerEntries) {
    switch (e.entryType) {
      case "BOOKING_GROSS":
        grossBookingValue += e.amount;
        break;
      case "PLATFORM_COMMISSION":
        platformCommission += e.amount;
        break;
      case "PROVIDER_SHARE":
        providerShare += e.amount;
        break;
      case "REFUND_DEBIT":
        refunds += e.amount;
        break;
      case "PAYMENT_GATEWAY_FEE":
        paymentFees += e.amount;
        break;
      default:
        break;
    }
  }

  let pendingSettlements = 0;
  let completedSettlements = 0;
  for (const s of settlements) {
    if (s.status === "PAID") {
      completedSettlements += s.netAmount;
    } else {
      pendingSettlements += s.netAmount;
    }
  }

  return {
    grossBookingValue: r2(grossBookingValue),
    platformCommission: r2(platformCommission),
    providerShare: r2(providerShare),
    refunds: r2(refunds),
    paymentFees: r2(paymentFees),
    pendingSettlements: r2(pendingSettlements),
    completedSettlements: r2(completedSettlements),
  };
}
