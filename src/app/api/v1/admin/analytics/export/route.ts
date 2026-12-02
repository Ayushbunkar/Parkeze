import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireApiAuth } from "@/lib/auth-guard";

export async function GET(request: NextRequest) {
  const authResult = await requireApiAuth({
    roles: ["SUPER_ADMIN", "FINANCE_ADMIN"],
  });
  if (authResult.errorResponse) return authResult.errorResponse;

  const format = request.nextUrl.searchParams.get("format") || "csv";
  const city = request.nextUrl.searchParams.get("city")?.trim() || null;

  const bookings = await prisma.propertyBooking.findMany({
    where: city ? { property: { city } } : undefined,
    include: { property: { select: { name: true, city: true } } },
    orderBy: { createdAt: "desc" },
    take: 500,
  });

  const headers = [
    "Booking Code",
    "Property",
    "City",
    "Status",
    "Gross Total",
    "Commission",
    "Provider Earnings",
    "Created At",
  ];
  const rows = bookings.map((b) => [
    b.bookingCode,
    b.property.name,
    b.property.city,
    b.status,
    Number(b.totalAmount),
    Number(b.commissionAmount),
    Number(b.providerEarnings),
    b.createdAt.toISOString(),
  ]);

  if (format === "pdf") {
    const html = `<!doctype html><html><head><meta charset="utf-8"><title>ParkEazy BI Report</title><style>body{font-family:sans-serif;padding:24px}table{width:100%;border-collapse:collapse}th,td{border:1px solid #cbd5e1;padding:6px 8px;font-size:12px;text-align:left}th{background:#102a56;color:#fff}</style></head><body><h1>ParkEazy Business Intelligence Export</h1><p>City filter: ${city ?? "All Cities"}</p><table><thead><tr>${headers.map((h) => `<th>${h}</th>`).join("")}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table></body></html>`;
    return new NextResponse(html, {
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Content-Disposition": 'inline; filename="parkeazy-bi-report.html"',
      },
    });
  }

  const csv = [
    headers.join(","),
    ...rows.map((r) =>
      r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")
    ),
  ].join("\n");

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="parkeazy-bi-report.csv"',
    },
  });
}
