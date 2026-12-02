import { redirect } from "next/navigation";
import { getServerActor } from "@/lib/auth-guard";
import { getRoleHomePath } from "@/lib/rbac";

export default async function DashboardRedirectPage() {
  const actor = await getServerActor();
  if (!actor) {
    redirect("/login");
  }
  if (!actor.isActive) {
    redirect("/account-disabled");
  }
  redirect(getRoleHomePath(actor.role));
}
