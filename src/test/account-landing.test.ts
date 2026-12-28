import { describe, expect, it } from "vitest";
import { getAccountLanding } from "@/lib/account-landing";

describe("account landing", () => {
  it("takes tenant accounts to the tenant dashboard", () => {
    expect(getAccountLanding("tenant", [])).toEqual({
      destination: "/dashboard",
      requestLandlordAccess: false,
    });
  });

  it("requests approval before an unapproved landlord enters management", () => {
    expect(getAccountLanding("landlord", [])).toEqual({
      destination: "/list-a-house",
      requestLandlordAccess: true,
    });
  });

  it("takes approved landlords and administrators to landlord management", () => {
    expect(getAccountLanding("landlord", ["landlord"])).toEqual({
      destination: "/landlord-dashboard",
      requestLandlordAccess: false,
    });
    expect(getAccountLanding("landlord", ["admin"])).toEqual({
      destination: "/landlord-dashboard",
      requestLandlordAccess: false,
    });
  });
});