"use client";

import * as React from "react";
import { CheckCircle2, ShieldAlert, UserCheck, UserX, XCircle } from "lucide-react";
import {
  Badge,
  Button,
  DataTable,
  Select,
  useToast,
  type ColumnDef,
} from "@/components/ds";
import { ROLE_LABELS, USER_ROLES, type UserRole } from "@/lib/rbac";

export interface AdminUserRow {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: UserRole;
  isActive: boolean;
  emailVerified: boolean;
  phoneVerified: boolean;
  providerProfile: {
    id: string;
    businessName: string;
    category: string;
    status:
      | "INCOMPLETE"
      | "PENDING_VERIFICATION"
      | "UNDER_REVIEW"
      | "APPROVED"
      | "SUSPENDED"
      | "REJECTED";
  } | null;
}

export function UserManagementClient({
  initialUsers,
  canAssignRoles,
  canApproveProviders,
}: {
  initialUsers: AdminUserRow[];
  canAssignRoles: boolean;
  canApproveProviders: boolean;
}) {
  const { toast } = useToast();
  const [users, setUsers] = React.useState<AdminUserRow[]>(initialUsers);
  const [busyId, setBusyId] = React.useState<string | null>(null);

  const updateUser = async (
    userId: string,
    payload: { role?: UserRole; isActive?: boolean }
  ) => {
    setBusyId(userId);
    try {
      const res = await fetch(`/api/v1/admin/users/${userId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        toast({
          title: "Update failed",
          description: json?.error?.message || "Permission denied.",
          variant: "error",
        });
        return;
      }
      setUsers((prev) =>
        prev.map((u) => (u.id === userId ? { ...u, ...json.data } : u))
      );
      toast({
        title: "User updated",
        description: "Permissions and account state saved.",
        variant: "success",
      });
    } finally {
      setBusyId(null);
    }
  };

  const reviewProvider = async (
    profileId: string,
    status: "APPROVED" | "REJECTED"
  ) => {
    setBusyId(profileId);
    try {
      const res = await fetch(`/api/v1/admin/providers/${profileId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast({
          title: "Review failed",
          description: json?.error?.message || "Permission denied.",
          variant: "error",
        });
        return;
      }
      setUsers((prev) =>
        prev.map((u) =>
          u.providerProfile?.id === profileId
            ? {
                ...u,
                providerProfile: { ...u.providerProfile, status: json.data.status },
              }
            : u
        )
      );
      toast({
        title: `Provider ${status.toLowerCase()}`,
        variant: status === "APPROVED" ? "success" : "warning",
      });
    } finally {
      setBusyId(null);
    }
  };

  const columns: ColumnDef<AdminUserRow>[] = [
    {
      key: "name",
      header: "User",
      sortable: true,
      sortValue: (r) => r.name,
      render: (r) => (
        <div>
          <p className="font-semibold text-[var(--text-primary)]">{r.name}</p>
          <p className="text-xs text-[var(--text-muted)]">{r.email}</p>
        </div>
      ),
    },
    {
      key: "role",
      header: "Role",
      sortable: true,
      sortValue: (r) => r.role,
      render: (r) =>
        canAssignRoles ? (
          <Select
            aria-label={`Role for ${r.name}`}
            value={r.role}
            disabled={busyId === r.id}
            onChange={(e) =>
              updateUser(r.id, { role: e.target.value as UserRole })
            }
            className="h-9 min-h-[36px] text-xs"
            options={USER_ROLES.map((role) => ({
              value: role,
              label: ROLE_LABELS[role],
            }))}
          />
        ) : (
          <Badge variant="primary">{ROLE_LABELS[r.role]}</Badge>
        ),
    },
    {
      key: "provider",
      header: "Provider Onboarding",
      render: (r) =>
        r.providerProfile ? (
          <div className="flex flex-col gap-1">
            <span className="text-xs font-medium text-[var(--text-primary)]">
              {r.providerProfile.businessName}
            </span>
            <Badge
              variant={
                r.providerProfile.status === "APPROVED"
                  ? "success"
                  : r.providerProfile.status === "PENDING_VERIFICATION" ||
                    r.providerProfile.status === "UNDER_REVIEW"
                  ? "warning"
                  : "danger"
              }
              dot
            >
              {r.providerProfile.status}
            </Badge>
          </div>
        ) : (
          <span className="text-xs text-[var(--text-subtle)]">—</span>
        ),
    },
    {
      key: "status",
      header: "Account",
      render: (r) => (
        <Badge variant={r.isActive ? "teal" : "danger"} dot>
          {r.isActive ? "Active" : "Deactivated"}
        </Badge>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      align: "right",
      render: (r) => (
        <div className="flex items-center justify-end gap-2">
          {canApproveProviders &&
            (r.providerProfile?.status === "PENDING_VERIFICATION" ||
              r.providerProfile?.status === "UNDER_REVIEW") && (
              <>
                <Button
                  size="sm"
                  variant="teal"
                  disabled={busyId === r.providerProfile.id}
                  onClick={() =>
                    reviewProvider(r.providerProfile!.id, "APPROVED")
                  }
                  leftIcon={<CheckCircle2 className="h-3.5 w-3.5" />}
                >
                  Approve
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={busyId === r.providerProfile.id}
                  onClick={() =>
                    reviewProvider(r.providerProfile!.id, "REJECTED")
                  }
                  leftIcon={<XCircle className="h-3.5 w-3.5" />}
                >
                  Reject
                </Button>
              </>
            )}

          <Button
            size="sm"
            variant={r.isActive ? "outline" : "primary"}
            disabled={busyId === r.id}
            onClick={() => updateUser(r.id, { isActive: !r.isActive })}
            leftIcon={
              r.isActive ? (
                <UserX className="h-3.5 w-3.5" />
              ) : (
                <UserCheck className="h-3.5 w-3.5" />
              )
            }
          >
            {r.isActive ? "Deactivate" : "Activate"}
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      {!canAssignRoles && (
        <div className="flex items-center gap-2 rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--bg-surface-muted)] px-4 py-2.5 text-xs text-[var(--text-muted)]">
          <ShieldAlert className="h-4 w-4 text-[var(--brand-primary)]" />
          Role reassignment is restricted to SUPER_ADMIN.
        </div>
      )}
      <DataTable
        data={users}
        columns={columns}
        keyExtractor={(r) => r.id}
        caption="Platform users and provider onboarding applications"
        searchPlaceholder="Search users by name or email..."
        searchFilter={(r, q) =>
          r.name.toLowerCase().includes(q) ||
          r.email.toLowerCase().includes(q) ||
          (r.providerProfile?.businessName.toLowerCase().includes(q) ?? false)
        }
        pageSize={8}
      />
    </div>
  );
}
