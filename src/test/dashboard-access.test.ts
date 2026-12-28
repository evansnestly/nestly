import { describe, expect, it } from "vitest";
import { getLandlordDashboardAction } from "@/lib/dashboard-access";

describe("landlord dashboard switch", () => {
  it("offers tenant-only accounts a way to enable landlord access", () => {
    expect(getLandlordDashboardAction([])).toBe("enable");
  });

  it("opens the landlord dashboard for landlords and administrators", () => {
    expect(getLandlordDashboardAction(["landlord"])).toBe("open");
    expect(getLandlordDashboardAction(["admin"])).toBe("open");
  });
});
