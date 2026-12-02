import { z } from "zod";

export const propertyUpsertSchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(2, "Property name is required").max(120),
  category: z.enum([
    "GARAGE",
    "SURFACE_LOT",
    "MALL_COMMERCIAL",
    "AIRPORT_TRANSIT",
    "VALET_HUB",
    "EV_HUB",
  ]),
  description: z.string().trim().max(1000).optional(),
  addressLine1: z.string().trim().min(4, "Address is required").max(200),
  city: z.string().trim().min(2).max(80),
  state: z.string().trim().min(2).max(80),
  postalCode: z.string().trim().min(3).max(20),
  country: z.string().trim().min(2).max(60).default("US"),
  latitude: z.coerce.number().min(-90).max(90),
  longitude: z.coerce.number().min(-180).max(180),
  photos: z.array(z.string().trim().min(1)).default([]),
  amenities: z.array(z.string().trim().min(1)).default([]),
  accessInstructions: z.string().trim().max(1000).optional(),
  verificationDocUrl: z.string().trim().optional(),
  totalAuthorizedCapacity: z.coerce.number().int().min(1).max(20000),
  providerReservedCapacity: z.coerce.number().int().min(0).max(20000).default(0),
  marketplaceAllocatedCapacity: z.coerce.number().int().min(0).max(20000),
  openingHours: z.record(z.string(), z.unknown()).optional(),
});

export const spaceUpsertSchema = z.object({
  id: z.string().optional(),
  propertyId: z.string().min(1, "Property is required"),
  identifier: z.string().trim().min(1, "Space identifier is required").max(32),
  floorOrZone: z.string().trim().max(40).optional(),
  category: z.enum([
    "STANDARD",
    "COMPACT",
    "SUV",
    "EV_CHARGING",
    "ACCESSIBLE",
    "MOTORCYCLE",
  ]),
  vehicleCompatibility: z.array(z.string()).default(["Sedan", "SUV"]),
  isCovered: z.boolean().default(true),
  hasEvCharging: z.boolean().default(false),
  isAccessible: z.boolean().default(false),
  facilities: z.array(z.string()).default([]),
  isActive: z.boolean().default(true),
  currentState: z
    .enum([
      "AVAILABLE",
      "HELD",
      "BOOKED",
      "OCCUPIED",
      "BLOCKED",
      "MAINTENANCE",
      "INACTIVE",
    ])
    .default("AVAILABLE"),
});

export const availabilityBlockSchema = z.object({
  propertyId: z.string().min(1),
  spaceId: z.string().optional().nullable(),
  blockType: z.enum([
    "SLOT_BLOCK",
    "TIME_RANGE_BLOCK",
    "HOLIDAY",
    "TEMPORARY_CLOSURE",
  ]),
  title: z.string().trim().min(2, "Block title is required").max(120),
  startAt: z.string().min(1),
  endAt: z.string().min(1),
});

export const pricingRuleSchema = z.object({
  propertyId: z.string().min(1),
  hourlyPrice: z.coerce.number().min(0).max(500),
  dailyPrice: z.coerce.number().min(0).max(5000),
  minDurationMinutes: z.coerce.number().int().min(15).max(1440),
  maxDurationMinutes: z.coerce.number().int().min(30).max(43200),
  gracePeriodMinutes: z.coerce.number().int().min(0).max(120),
  overtimeHourlyRate: z.coerce.number().min(0).max(500),
  overnightPrice: z.coerce.number().min(0).max(1000),
  vehicleCategoryRates: z.record(z.string(), z.coerce.number().min(0)),
  cancellationPolicy: z.string().trim().min(5).max(500),
});

export const staffCreateSchema = z.object({
  propertyId: z.string().min(1),
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email(),
  phone: z.string().trim().max(20).optional(),
  role: z.enum(["PROVIDER_MANAGER", "PARKING_ATTENDANT"]),
});

export const supportTicketSchema = z.object({
  subject: z.string().trim().min(3).max(140),
  message: z.string().trim().min(10).max(2000),
});
