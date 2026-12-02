import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireApiAuth } from "@/lib/auth-guard";
import { getActorProviderProfile } from "@/lib/provider-service";

type ReportType =
  | "bookings"
  | "earnings"
  | "inventory"
  | "occupancy"
  | "settlements"
  | "staff_activity";

function toCsv(headers: string[], rows: Array<Array<string | number | null | undefined>>): string {
  const escape = (v: string | number | null | undefined) => {
    const s = String(v ?? "");
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [headers.map(escape).join(","), ...rows.map((r) => r.map(escape).join(","))].join(
    "\n"
  );
}

export async function GET(request: NextRequest) {
  const authResult = await requireApiAuth({ permission: "facilities:manage_assigned" });
  if (authResult.errorResponse) return authResult.errorResponse;

  const profile = await getActorProviderProfile(authResult.actor);
  if (!profile) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "Provider profile not found." } },
      { status: 404 }
    );
  }

  const reportType = (request.nextUrl.searchParams.get("type") || "bookings") as ReportType;
  const format = request.nextUrl.searchParams.get("format") || "csv";
  const propertyId = request.nextUrl.searchParams.get("propertyId");

  const properties = await prisma.parkingProperty.findMany({
    where: {
      providerId: profile.id,
      ...(propertyId && propertyId !== "ALL" ? { id: propertyId } : {}),
    },
    include: { spaces: true },
  });
  const propertyIds = properties.map((p) => p.id);

  let headers: string[] = [];
  let rows: Array<Array<string | number | null | undefined>> = [];

  if (reportType === "bookings" || reportType === "earnings") {
    const bookings = await prisma.propertyBooking.findMany({
      where: { propertyId: { in: propertyIds } },
      include: { property: { select: { name: true } } },
      orderBy: { createdAt: "desc" },
      take: 500,
    });
    headers = ["Booking Number", "Property", "Customer", "Status", "Total Amount", "Provider Earnings", "Start Time", "End Time"];
    rows = bookings.map((b) => [
      b.bookingCode,
      b.property.name,
      b.customerName,
      b.status,
      Number(b.totalAmount),
      Number(b.providerEarnings),
      b.startTime.toISOString(),
      b.endTime.toISOString(),
    ]);
  } else if (reportType === "inventory" || reportType === "occupancy") {
    headers = ["Property", "Space Identifier", "Category", "Current State", "Active", "Covered"];
    rows = properties.flatMap((p) =>
      p.spaces.map((s) => [
        p.name,
        s.identifier,
        s.category,
        s.currentState,
        s.isActive ? "YES" : "NO",
        s.isCovered ? "YES" : "NO",
      ])
    );
  } else if (reportType === "settlements") {
    const settlements = await prisma.settlementRecord.findMany({
      where: { providerId: profile.id },
      orderBy: { createdAt: "desc" },
    });
    headers = ["Settlement ID", "Period", "Gross Amount", "Commission", "Net Amount", "Status", "Paid At"];
    rows = settlements.map((s) => [
      s.id,
      s.periodLabel,
      Number(s.grossAmount),
      Number(s.commissionAmount),
      Number(s.netAmount),
      s.status,
      s.paidAt?.toISOString() ?? "",
    ]);
  } else {
    const shifts = await prisma.staffShift.findMany({
      where: { propertyId: { in: propertyIds } },
      orderBy: { shiftDate: "desc" },
      take: 200,
    });
    headers = ["Shift ID", "Property ID", "Staff ID", "Date", "Start", "End", "Attendance"];
    rows = shifts.map((s) => [
      s.id,
      s.propertyId,
      s.staffId,
      s.shiftDate.toISOString().slice(0, 10),
      s.startTime,
      s.endTime,
      s.attendance,
    ]);
  }

  if (format === "pdf") {
    const html = `<!doctype html><html><head><meta charset="utf-8"><title>ParkEazy ${reportType} Report</title><style>body{font-family:sans-serif;padding:24px}table{width:100%;border-collapse:collapse}th,td{border:1px solid #cbd5e1;padding:6px 8px;font-size:12px;text-align:left}th{background:#102a56;color:#fff}</style></head><body><h1>ParkEazy ${reportType.toUpperCase()} Report</h1><p>Provider: ${profile.businessName}</p><table><thead><tr>${headers.map((h) => `<th>${h}</th>`).join("")}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${c ?? ""}</td>`).join("")}</tr>`).join("")}</tbody></table></body></html>`;
    return new NextResponse(html, {
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Content-Disposition": `inline; filename="parkeazy-${reportType}-report.html"`,
      },
    });
  }

  const csv = toCsv(headers, rows);
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="parkeazy-${reportType}-report.csv"`,
    },
  });
}
