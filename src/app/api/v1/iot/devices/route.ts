import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireApiAuth } from "@/lib/auth-guard";
import {
  detectOfflineDevices,
  evaluateAnprAccess,
  evaluateGateUnlock,
  hashDeviceSecret,
  verifyDeviceSecret,
} from "@/lib/iot-gateway";

const registerDeviceSchema = z.object({
  propertyId: z.string().min(1),
  spaceId: z.string().optional(),
  deviceType: z.enum([
    "OCCUPANCY_SENSOR",
    "GATE_CONTROLLER",
    "ANPR_CAMERA",
    "COUNTER",
  ]),
  deviceSerial: z.string().trim().min(4).max(80),
  secret: z.string().min(12).max(128),
  anprLegalAuthorized: z.boolean().default(false),
});

const deviceActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("ingest_event"),
    deviceSerial: z.string().min(1),
    deviceSecret: z.string().min(1),
    eventType: z.enum([
      "OCCUPANCY_CHANGED",
      "VEHICLE_DETECTED",
      "ANPR_READ",
      "HEARTBEAT",
      "GATE_OPENED",
      "GATE_CLOSED",
      "ERROR",
    ]),
    plate: z.string().optional(),
    confidence: z.coerce.number().min(0).max(1).optional(),
    payload: z.record(z.string(), z.unknown()).optional(),
  }),
  z.object({
    action: z.literal("gate_unlock"),
    deviceId: z.string().min(1),
    propertyId: z.string().min(1),
    qrToken: z.string().optional(),
    bookingId: z.string().optional(),
    isEmergencyOverride: z.boolean().default(false),
  }),
]);

export async function GET(request: NextRequest) {
  const authResult = await requireApiAuth({
    roles: ["SUPER_ADMIN", "PROVIDER_OWNER", "PROVIDER_MANAGER", "PARKING_ATTENDANT"],
  });
  if (authResult.errorResponse) return authResult.errorResponse;

  const propertyId = request.nextUrl.searchParams.get("propertyId");
  const devices = await prisma.ioTDeviceRegistry.findMany({
    where: propertyId ? { propertyId } : undefined,
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  const offlineDevices = detectOfflineDevices(devices);

  return NextResponse.json({
    data: {
      devices: devices.map((d) => ({ ...d, secretHash: undefined })),
      offlineCount: offlineDevices.length,
    },
  });
}

export async function POST(request: NextRequest) {
  const authResult = await requireApiAuth({
    roles: ["SUPER_ADMIN", "PROVIDER_OWNER", "PROVIDER_MANAGER"],
  });
  if (authResult.errorResponse) return authResult.errorResponse;

  const parsed = registerDeviceSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: parsed.error.issues[0]?.message } },
      { status: 400 }
    );
  }

  const device = await prisma.ioTDeviceRegistry.create({
    data: {
      propertyId: parsed.data.propertyId,
      spaceId: parsed.data.spaceId ?? null,
      deviceType: parsed.data.deviceType,
      deviceSerial: parsed.data.deviceSerial,
      secretHash: hashDeviceSecret(parsed.data.secret),
      anprLegalAuthorized: parsed.data.anprLegalAuthorized,
      lastHeartbeatAt: new Date(),
    },
  });

  await prisma.auditLog.create({
    data: {
      actorId: authResult.actor.id,
      action: "IOT_DEVICE_REGISTERED",
      targetType: "IoTDeviceRegistry",
      targetId: device.id,
      metadata: { deviceType: device.deviceType, propertyId: device.propertyId },
    },
  });

  return NextResponse.json(
    { data: { ...device, secretHash: undefined } },
    { status: 201 }
  );
}

export async function PATCH(request: NextRequest) {
  const body = await request.json();
  const parsed = deviceActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: parsed.error.issues[0]?.message } },
      { status: 400 }
    );
  }

  if (parsed.data.action === "ingest_event") {
    const device = await prisma.ioTDeviceRegistry.findUnique({
      where: { deviceSerial: parsed.data.deviceSerial },
    });
    if (!device || !verifyDeviceSecret(parsed.data.deviceSecret, device.secretHash)) {
      return NextResponse.json(
        { error: { code: "UNAUTHORIZED_DEVICE", message: "Invalid device credentials." } },
        { status: 401 }
      );
    }

    let anprDecision = null;
    if (parsed.data.eventType === "ANPR_READ" && parsed.data.plate) {
      anprDecision = evaluateAnprAccess({
        legalAuthorized: device.anprLegalAuthorized,
        plate: parsed.data.plate,
        confidence: parsed.data.confidence ?? 0,
      });
    }

    const event = await prisma.ioTDeviceEvent.create({
      data: {
        deviceId: device.id,
        eventType: parsed.data.eventType,
        payload: {
          ...(parsed.data.payload ?? {}),
          ...(anprDecision ? { anprDecision } : {}),
        },
      },
    });

    await prisma.ioTDeviceRegistry.update({
      where: { id: device.id },
      data: { lastHeartbeatAt: new Date(), healthStatus: "ONLINE" },
    });

    return NextResponse.json({ data: { event, anprDecision } });
  }

  const authResult = await requireApiAuth({
    roles: ["SUPER_ADMIN", "PROVIDER_OWNER", "PROVIDER_MANAGER", "PARKING_ATTENDANT"],
  });
  if (authResult.errorResponse) return authResult.errorResponse;

  const booking = parsed.data.bookingId
    ? await prisma.propertyBooking.findUnique({
        where: { id: parsed.data.bookingId },
        select: { status: true },
      })
    : null;

  const gateCheck = evaluateGateUnlock({
    qrToken: parsed.data.qrToken,
    propertyId: parsed.data.propertyId,
    bookingStatus: booking?.status ?? null,
    isEmergencyOverride: parsed.data.isEmergencyOverride,
  });

  if (!gateCheck.unlock) {
    return NextResponse.json(
      { error: { code: "GATE_UNLOCK_DENIED", message: gateCheck.reason } },
      { status: 403 }
    );
  }

  const cmd = await prisma.ioTGateCommand.create({
    data: {
      deviceId: parsed.data.deviceId,
      bookingId: parsed.data.bookingId ?? null,
      command: parsed.data.isEmergencyOverride ? "EMERGENCY_OPEN" : "UNLOCK",
      issuedById: authResult.actor.id,
      status: "EXECUTED",
      executedAt: new Date(),
    },
  });

  await prisma.auditLog.create({
    data: {
      actorId: authResult.actor.id,
      action: `IOT_GATE_${cmd.command}`,
      targetType: "IoTGateCommand",
      targetId: cmd.id,
      metadata: { reason: gateCheck.reason },
    },
  });

  return NextResponse.json({ data: cmd });
}
