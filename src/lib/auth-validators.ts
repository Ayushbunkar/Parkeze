import { z } from "zod";
import { USER_ROLES } from "./rbac";

export const customerRegisterSchema = z.object({
  name: z.string().trim().min(2, "Full name is required").max(80),
  email: z.string().trim().email("Enter a valid email address"),
  phone: z
    .string()
    .trim()
    .min(7, "Enter a valid phone number")
    .max(20),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128),
});

export const providerOnboardingSchema = z.object({
  ownerName: z.string().trim().min(2, "Owner name is required").max(80),
  businessEmail: z.string().trim().email("Enter a valid business email"),
  phone: z.string().trim().min(7, "Enter a valid phone number").max(20),
  businessName: z.string().trim().min(2, "Business name is required").max(120),
  category: z.enum([
    "GARAGE",
    "SURFACE_LOT",
    "MALL_COMMERCIAL",
    "AIRPORT_TRANSIT",
    "VALET_HUB",
    "EV_HUB",
  ]),
  propertyCount: z.coerce.number().int().min(1).max(500).default(1),
  addressLine1: z.string().trim().min(4, "Property address is required").max(200),
  city: z.string().trim().min(2, "City is required").max(80),
  state: z.string().trim().min(2, "State/Province is required").max(80),
  postalCode: z.string().trim().min(3, "Postal code is required").max(20),
  country: z.string().trim().min(2).max(60).default("US"),
  taxId: z.string().trim().max(50).optional(),
  registrationNumber: z.string().trim().min(3, "Business registration number is required").max(80),
  verificationNotes: z.string().trim().max(500).optional(),
  verificationDocUrl: z.string().trim().url("Enter a valid document URL").optional().or(z.literal("")),
});

export const sendPhoneOtpSchema = z.object({
  phone: z.string().trim().min(7).max(20),
});

export const verifyPhoneOtpSchema = z.object({
  phone: z.string().trim().min(7).max(20),
  code: z.string().trim().regex(/^\d{6}$/, "OTP must be 6 digits"),
});

export const adminUpdateUserSchema = z.object({
  role: z.enum(USER_ROLES).optional(),
  isActive: z.boolean().optional(),
});

export const adminReviewProviderSchema = z.object({
  status: z.enum(["UNDER_REVIEW", "APPROVED", "REJECTED", "SUSPENDED"]),
  rejectionReason: z.string().trim().max(300).optional(),
});
