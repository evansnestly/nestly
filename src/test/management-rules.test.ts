import { describe, expect, it } from "vitest";

import { canEnterManagement, canManageProperty, dashboardForAccount } from "@/lib/management-rules";

describe("management authorization", () => {
  it("routes users by database role before their account preference", () => {
    expect(dashboardForAccount(["admin"], "landlord")).toBe("/admin/dashboard");
    expect(dashboardForAccount(["landlord"], "tenant")).toBe("/landlord/dashboard");
    expect(dashboardForAccount([], "tenant")).toBe("/dashboard");
  });

  it("does not grant management access from the landlord signup preference", () => {
    expect(dashboardForAccount([], "landlord")).toBe("/landlord/dashboard");
    expect(canEnterManagement([], "landlord")).toBe(false);
    expect(canEnterManagement([], "admin")).toBe(false);
  });

  it("limits landlord property operations to owned listings", () => {
    expect(canManageProperty(["landlord"], "landlord-a", "landlord-a")).toBe(true);
    expect(canManageProperty(["landlord"], "landlord-a", "landlord-b")).toBe(false);
    expect(canManageProperty(["admin"], "admin-a", "landlord-b")).toBe(true);
  });
});
