import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { NextResponse } from "next/server";
import { auth } from "./auth";
import { prisma } from "./db";
import {
  canPublishPublicListing,
  getRoleHomePath,
  hasAnyRole,
  hasPermission,
  isValidRole,
  type Permission,
  type ProviderStatus,
  type UserRole,
} from "./rbac";

export interface AuthenticatedActor {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: UserRole;
  isActive: boolean;
  emailVerified: boolean;
  phoneVerified: boolean;
  providerStatus: ProviderStatus | null;
}

export async function getServerActor(): Promise<AuthenticatedActor | null> {
  const session = await auth.api.getSession({
    headers: await headers(),
  });
  if (!session?.user?.id) return null;

  const dbUser = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      role: true,
      isActive: true,
      emailVerified: true,
      phoneVerified: true,
      providerProfile: {
        select: { status: true },
      },
    },
  });

  if (!dbUser || !isValidRole(dbUser.role)) return null;

  return {
    id: dbUser.id,
    name: dbUser.name,
    email: dbUser.email,
    phone: dbUser.phone,
    role: dbUser.role,
    isActive: dbUser.isActive,
    emailVerified: dbUser.emailVerified,
    phoneVerified: dbUser.phoneVerified,
    providerStatus: dbUser.providerProfile?.status ?? null,
  };
}

/** Server Component page guard: verifies session, active status, and allowed roles. */
export async function requirePageRole(
  allowedRoles: readonly UserRole[]
): Promise<AuthenticatedActor> {
  const actor = await getServerActor();
  if (!actor) {
    redirect("/login");
  }
  if (!actor.isActive) {
    redirect("/account-disabled");
  }
  if (!hasAnyRole(actor.role, allowedRoles)) {
    redirect(getRoleHomePath(actor.role));
  }
  return actor;
}

/** API Route guard: verifies session, active status, and optional roles/permission. */
export async function requireApiAuth(options?: {
  roles?: readonly UserRole[];
  permission?: Permission;
  requireApprovedProvider?: boolean;
}): Promise<
  | { actor: AuthenticatedActor; errorResponse?: never }
  | { actor?: never; errorResponse: NextResponse }
> {
  const actor = await getServerActor();
  if (!actor) {
    return {
      errorResponse: NextResponse.json(
        { error: { code: "UNAUTHORIZED", message: "Authentication required." } },
        { status: 401 }
      ),
    };
  }

  if (!actor.isActive) {
    return {
      errorResponse: NextResponse.json(
        {
          error: {
            code: "ACCOUNT_DEACTIVATED",
            message: "Your account has been deactivated. Contact support.",
          },
        },
        { status: 403 }
      ),
    };
  }

  if (options?.roles && !hasAnyRole(actor.role, options.roles)) {
    return {
      errorResponse: NextResponse.json(
        {
          error: {
            code: "FORBIDDEN",
            message: "You do not have the required role for this action.",
          },
        },
        { status: 403 }
      ),
    };
  }

  if (options?.permission && !hasPermission(actor.role, options.permission)) {
    return {
      errorResponse: NextResponse.json(
        {
          error: {
            code: "FORBIDDEN",
            message: `Missing permission: ${options.permission}`,
          },
        },
        { status: 403 }
      ),
    };
  }

  if (
    options?.requireApprovedProvider &&
    !canPublishPublicListing(actor.role, actor.providerStatus)
  ) {
    return {
      errorResponse: NextResponse.json(
        {
          error: {
            code: "PROVIDER_NOT_APPROVED",
            message:
              "Provider onboarding must be approved by an administrator before publishing public parking listings.",
          },
        },
        { status: 403 }
      ),
    };
  }

  return { actor };
}
