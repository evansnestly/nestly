import { describe, expect, it } from "vitest";
import { getAccountLanding, getRoleLanding } from "@/lib/account-landing";

describe("account landing", () => {
  it("takes tenant accounts to the tenant dashboard", () => {
    expect(getAccountLanding("tenant")).toBe("/dashboard");
  });

  it("takes landlord accounts directly to the landlord dashboard", () => {
    expect(getAccountLanding("landlord")).toBe("/landlord-dashboard");
  });

  it("defaults unknown choices to the tenant dashboard", () => {
    expect(getAccountLanding(null)).toBe("/dashboard");
  });

  it("keeps a landlord account in the landlord dashboard", () => {
    expect(getRoleLanding(["landlord"])).toBe("/landlord-dashboard");
  });

  it("keeps a tenant account in the tenant dashboard", () => {
    expect(getRoleLanding([])).toBe("/dashboard");
  });
});
