export function getLandlordDashboardAction(roles: readonly string[]) {
  return roles.includes("landlord") || roles.includes("admin") ? "open" : "enable";
}
