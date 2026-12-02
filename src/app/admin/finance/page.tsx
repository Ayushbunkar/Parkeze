import Link from "next/link";
import {
  BadgeDollarSign,
  Landmark,
  Percent,
  Receipt,
  RefreshCcw,
  ShieldAlert,
  Wallet,
} from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  MetricCard,
  PageHeader,
} from "@/components/ds";
import { AdminShell } from "@/components/admin/admin-shell";
import { requirePageRole } from "@/lib/auth-guard";
import { prisma } from "@/lib/db";
import { computeFinanceSummary } from "@/lib/finance-ledger";

export default async function AdminFinanceDashboardPage() {
  const actor = await requirePageRole(["FINANCE_ADMIN", "SUPER_ADMIN"]);

  const [ledgerRows, settlementRows, payments, refunds] = await Promise.all([
    prisma.financialLedgerEntry.findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
    }),
    prisma.settlementRecord.findMany({
      orderBy: { createdAt: "desc" },
    }),
    prisma.paymentTransaction.findMany({
      include: {
        booking: { select: { bookingCode: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 25,
    }),
    prisma.refundTransaction.findMany({
      orderBy: { createdAt: "desc" },
      take: 25,
    }),
  ]);

  const summary = computeFinanceSummary({
    ledgerEntries: ledgerRows.map((l) => ({
      entryType: l.entryType,
      amount: Number(l.amount),
    })),
    settlements: settlementRows.map((s) => ({
      netAmount: Number(s.netAmount),
      status: s.status,
    })),
  });

  return (
    <AdminShell user={actor}>
      <div className="space-y-6">
        <PageHeader
          title="Finance & Razorpay Ledger"
          description="Platform gross booking value, commissions, refunds, gateway fees, and settlement governance."
          breadcrumbs={[
            { label: "Admin", href: "/admin" },
            { label: "Finance" },
          ]}
          actions={
            <Link href="/admin">
              <Button variant="outline">Back to Users & Approvals</Button>
            </Link>
          }
        />

        <Card className="border-[var(--brand-primary-border)] bg-[var(--brand-primary-soft)]/30">
          <CardHeader className="py-3.5">
            <CardTitle className="flex items-center gap-2 text-sm text-[var(--brand-primary)]">
              <ShieldAlert className="h-4 w-4" />
              Manual Settlement Governance Active
            </CardTitle>
            <CardDescription>
              Provider payouts are held in pending settlement status and are never disbursed automatically without configured settlement integration and finance approval.
            </CardDescription>
          </CardHeader>
        </Card>

        {/* 7 Required Finance KPIs */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <MetricCard
            title="Gross Booking Value"
            value={`₹${summary.grossBookingValue.toFixed(2)}`}
            icon={<BadgeDollarSign className="h-4 w-4" />}
            accent="blue"
          />
          <MetricCard
            title="Platform Commission"
            value={`₹${summary.platformCommission.toFixed(2)}`}
            icon={<Percent className="h-4 w-4" />}
            accent="teal"
          />
          <MetricCard
            title="Provider Share"
            value={`₹${summary.providerShare.toFixed(2)}`}
            icon={<Wallet className="h-4 w-4" />}
            accent="blue"
          />
          <MetricCard
            title="Refunds"
            value={`₹${summary.refunds.toFixed(2)}`}
            icon={<RefreshCcw className="h-4 w-4" />}
            accent="neutral"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <MetricCard
            title="Payment Fees"
            value={`₹${summary.paymentFees.toFixed(2)}`}
            subtitle="Razorpay processing"
            icon={<Receipt className="h-4 w-4" />}
            accent="neutral"
          />
          <MetricCard
            title="Pending Settlements"
            value={`₹${summary.pendingSettlements.toFixed(2)}`}
            subtitle="Awaiting manual approval"
            icon={<Landmark className="h-4 w-4" />}
            accent="blue"
          />
          <MetricCard
            title="Completed Settlements"
            value={`₹${summary.completedSettlements.toFixed(2)}`}
            subtitle="Disbursed batches"
            icon={<Landmark className="h-4 w-4" />}
            accent="teal"
          />
        </div>

        {/* Transaction History */}
        <Card variant="elevated">
          <CardHeader>
            <CardTitle className="text-base">Razorpay Transaction History</CardTitle>
            <CardDescription>
              Server-verified orders, signature checks, and webhook confirmations
            </CardDescription>
          </CardHeader>
          <CardContent>
            {payments.length === 0 ? (
              <EmptyState
                title="No payment transactions yet"
                description="Razorpay orders and webhook confirmations will appear here."
              />
            ) : (
              <div className="space-y-2.5">
                {payments.map((p) => (
                  <div
                    key={p.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-md)] border border-[var(--border-subtle)] p-3 text-xs"
                  >
                    <div>
                      <span className="font-mono font-bold text-[var(--text-primary)]">
                        {p.razorpayOrderId}
                      </span>
                      <p className="text-[var(--text-muted)]">
                        Booking: {p.booking.bookingCode} · Sig:{" "}
                        {p.signatureVerified ? "Verified" : "Pending"} · Webhook:{" "}
                        {p.webhookConfirmed ? "Confirmed" : "Pending"}
                      </p>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <Badge
                        variant={
                          p.status === "CAPTURED"
                            ? "teal"
                            : p.status === "FAILED"
                            ? "danger"
                            : "warning"
                        }
                      >
                        {p.status}
                      </Badge>
                      <span className="font-bold text-sm">
                        {p.currency} {Number(p.amount).toFixed(2)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Financial Transaction Ledger */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              Financial Transaction Ledger ({ledgerRows.length} entries ·{" "}
              {refunds.length} refunds)
            </CardTitle>
            <CardDescription>
              Immutable double-entry style ledger for gross, commission, provider share, fees, and refunds
            </CardDescription>
          </CardHeader>
          <CardContent>
            {ledgerRows.length === 0 ? (
              <EmptyState
                title="Ledger is empty"
                description="Ledger entries are written atomically when Razorpay webhooks confirm payments or refunds."
              />
            ) : (
              <div className="space-y-2">
                {ledgerRows.map((entry) => (
                  <div
                    key={entry.id}
                    className="flex items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-2 text-xs last:border-b-0"
                  >
                    <div>
                      <Badge variant="outline">{entry.entryType}</Badge>
                      <span className="ml-2 text-[var(--text-secondary)]">
                        {entry.description}
                      </span>
                    </div>
                    <span className="font-mono font-semibold">
                      {entry.currency} {Number(entry.amount).toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AdminShell>
  );
}
