import { NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/auth-guard";

export async function POST() {
  const authResult = await requireApiAuth({
    permission: "provider:publish_listing",
    requireApprovedProvider: true,
  });
  if (authResult.errorResponse) return authResult.errorResponse;

  return NextResponse.json({
    data: {
      eligibleToPublish: true,
      providerId: authResult.actor.id,
      status: authResult.actor.providerStatus,
    },
  });
}
