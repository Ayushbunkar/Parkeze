import * as React from "react";
import { requirePageRole } from "@/lib/auth-guard";
import { CustomerShell } from "@/components/customer/customer-shell";
import { CustomerSearchClient } from "@/components/customer/customer-search-client";

export default async function CustomerSearchPage() {
  const actor = await requirePageRole(["CUSTOMER", "SUPER_ADMIN"]);

  return (
    <CustomerShell userName={actor.name}>
      <React.Suspense fallback={null}>
        <CustomerSearchClient />
      </React.Suspense>
    </CustomerShell>
  );
}
