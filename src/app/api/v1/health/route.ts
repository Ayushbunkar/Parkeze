import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET() {
  const startedAt = Date.now();
  try {
    await prisma.$queryRaw`SELECT 1`;
    const [processedWebhooksCount, failedNotificationsCount, openFraudAlertsCount] =
      await Promise.all([
        prisma.webhookEventLog.count(),
        prisma.notificationDispatchLog.count({
          where: { status: { in: ["FAILED", "DEAD_LETTER"] } },
        }),
        prisma.fraudAlert.count({ where: { status: "OPEN" } }),
      ]);

    return NextResponse.json({
      status: "ok",
      database: "connected",
      latencyMs: Date.now() - startedAt,
      uptimeSeconds: Math.floor(process.uptime()),
      observability: {
        processedWebhooksCount,
        failedNotificationsCount,
        openFraudAlertsCount,
      },
      timestamp: new Date().toISOString(),
    });
  } catch {
    return NextResponse.json(
      {
        status: "degraded",
        database: "unreachable",
        latencyMs: Date.now() - startedAt,
        timestamp: new Date().toISOString(),
      },
      { status: 503 }
    );
  }
}
