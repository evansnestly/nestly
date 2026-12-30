import { redirect } from "@tanstack/react-router";

import { getRoleLanding } from "@/lib/account-landing";
import { getMyRoles } from "@/lib/management.functions";

// Tenant pages are closed to landlord accounts, which are sent back to their own dashboard.
export async function requireTenantArea() {
  const roles = await getMyRoles();
  if (getRoleLanding(roles) === "/landlord-dashboard")
    throw redirect({ to: "/landlord-dashboard" });
}
