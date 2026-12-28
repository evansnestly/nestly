export type AccountType = "tenant" | "landlord";

export function getAccountLanding(accountType: unknown) {
  return accountType === "landlord" ? ("/landlord-dashboard" as const) : ("/dashboard" as const);
}
