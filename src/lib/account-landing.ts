export type AccountType = "tenant" | "landlord";

export function getAccountLanding(accountType: unknown, roles: readonly string[]) {
  if (accountType !== "landlord") {
    return { destination: "/dashboard" as const, requestLandlordAccess: false };
  }

  if (roles.includes("landlord") || roles.includes("admin")) {
    return { destination: "/landlord-dashboard" as const, requestLandlordAccess: false };
  }

  return { destination: "/list-a-house" as const, requestLandlordAccess: true };
}