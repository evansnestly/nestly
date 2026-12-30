export type AccountType = "tenant" | "landlord";

export function getAccountLanding(accountType: unknown) {
  return accountType === "landlord" ? ("/landlord-dashboard" as const) : ("/dashboard" as const);
}

// An account belongs to one dashboard: landlord accounts to the landlord dashboard, everyone else to the tenant one.
export function getRoleLanding(roles: readonly string[]) {
  return roles.includes("landlord") && !roles.includes("admin")
    ? ("/landlord-dashboard" as const)
    : ("/dashboard" as const);
}
