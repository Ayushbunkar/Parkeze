import crypto from "crypto";

const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
]);

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export function validateUploadFile({
  filename,
  mimeType,
  sizeBytes,
}: {
  filename: string;
  mimeType: string;
  sizeBytes: number;
}): { valid: boolean; reason?: string } {
  if (!filename || filename.trim().length === 0) {
    return { valid: false, reason: "Filename is required." };
  }
  if (!ALLOWED_MIME_TYPES.has(mimeType)) {
    return {
      valid: false,
      reason: "Unsupported file type. Allowed: JPEG, PNG, WebP, or PDF.",
    };
  }
  if (sizeBytes <= 0 || sizeBytes > MAX_FILE_SIZE_BYTES) {
    return {
      valid: false,
      reason: "File size must be between 1 byte and 5 MB.",
    };
  }
  return { valid: true };
}

export function buildStorageObjectKey(folder: string, filename: string): string {
  const safeName = filename.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-60);
  const id = crypto.randomBytes(6).toString("hex");
  return `${folder}/${Date.now()}-${id}-${safeName}`;
}

export function getPublicAssetUrl(objectKey: string): string {
  const cdn = process.env.NEXT_PUBLIC_CDN_URL || "https://cdn.parkeazy.app";
  return `${cdn.replace(/\/$/, "")}/${objectKey}`;
}
