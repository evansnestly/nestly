import { describe, expect, it } from "vitest";
import {
  canEnterManagement,
  canManageProperty,
  liveListingState,
  propertySubmissionSchema,
} from "@/lib/management-rules";

describe("management permissions", () => {
  it("allows administrators to enter both management dashboards", () => {
    expect(canEnterManagement(["admin"], "admin")).toBe(true);
    expect(canEnterManagement(["admin"], "landlord")).toBe(true);
  });
  it("does not allow tenants into either management dashboard", () => {
    expect(canEnterManagement([], "admin")).toBe(false);
    expect(canEnterManagement([], "landlord")).toBe(false);
  });
  it("does not allow landlords into administration", () => {
    expect(canEnterManagement(["landlord"], "admin")).toBe(false);
  });
  it("allows landlords to manage only their own properties", () => {
    expect(canManageProperty(["landlord"], "owner-a", "owner-a")).toBe(true);
    expect(canManageProperty(["landlord"], "owner-a", "owner-b")).toBe(false);
  });
  it("allows administrators to manage every landlord's records", () => {
    expect(canManageProperty(["admin"], "admin", "owner-a")).toBe(true);
    expect(canManageProperty(["admin"], "admin", "owner-b")).toBe(true);
  });
  it("publishes a landlord's property immediately without administrator approval", () => {
    expect(liveListingState).toEqual({ moderation_status: "approved", is_published: true });
  });
  it("requires real property details with positive rent and nonnegative deposits", () => {
    const submission = {
      title: "Test input only",
      description: "Schema validation input, not a stored property.",
      city: "Nairobi",
      neighborhood: "Kilimani",
      accommodation_type: "Studio",
      monthly_rent_kes: 15000,
      deposit_kes: 0,
      plot_id: null,
      amenities: [],
      availability: "available",
    };
    expect(propertySubmissionSchema.safeParse(submission).success).toBe(true);
    expect(propertySubmissionSchema.safeParse({ ...submission, monthly_rent_kes: 0 }).success).toBe(
      false,
    );
    expect(propertySubmissionSchema.safeParse({ ...submission, deposit_kes: -1 }).success).toBe(
      false,
    );
    expect(propertySubmissionSchema.safeParse({ ...submission, title: "" }).success).toBe(false);
  });
});
