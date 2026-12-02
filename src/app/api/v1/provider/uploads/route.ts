import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireApiAuth } from "@/lib/auth-guard";
import {
  buildStorageObjectKey,
  getPublicAssetUrl,
  validateUploadFile,
} from "@/lib/storage";

const uploadSchema = z.object({
  folder: z.enum(["property-photos", "verification-docs"]).default("property-photos"),
  filename: z.string().min(1),
  mimeType: z.string().min(1),
  sizeBytes: z.coerce.number().int(),
});

export async function POST(request: NextRequest) {
  const authResult = await requireApiAuth({ permission: "provider:onboard" });
  if (authResult.errorResponse) return authResult.errorResponse;

  const parsed = uploadSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid upload metadata." } },
      { status: 400 }
    );
  }

  const check = validateUploadFile(parsed.data);
  if (!check.valid) {
    return NextResponse.json(
      { error: { code: "INVALID_FILE", message: check.reason } },
      { status: 400 }
    );
  }

  const objectKey = buildStorageObjectKey(
    `${parsed.data.folder}/${authResult.actor.id}`,
    parsed.data.filename
  );

  return NextResponse.json(
    {
      data: {
        objectKey,
        publicUrl: getPublicAssetUrl(objectKey),
        storageMode: process.env.S3_BUCKET_NAME ? "r2_s3" : "dev_stub",
      },
    },
    { status: 201 }
  );
}
