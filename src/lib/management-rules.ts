import { z } from "zod";
export const propertySubmissionSchema = z.object({
  id: z.string().uuid().optional(),
  title: z.string().trim().min(3).max(160),
  description: z.string().trim().min(10).max(5000),
  city: z.string().trim().min(2).max(80),
  neighborhood: z.string().trim().min(2).max(120),
  accommodation_type: z.enum(["Studio", "Bedsitter", "One-bedroom", "Private room", "Shared room"]),
  monthly_rent_kes: z.number().int().positive(),
  deposit_kes: z.number().int().nonnegative(),
  plot_id: z.string().uuid().nullable(),
  amenities: z.array(z.string().trim().min(1).max(80)).max(30),
  availability: z.enum(["available", "limited", "unavailable"]),
});
export function canManageProperty(roles: string[], userId: string, ownerId: string | null) {
  return roles.includes("admin") || (roles.includes("landlord") && userId === ownerId);
}
export function canEnterManagement(roles: string[], mode: "admin" | "landlord") {
  return mode === "admin"
    ? roles.includes("admin")
    : roles.includes("landlord") || roles.includes("admin");
}
export function dashboardForAccount(roles: readonly string[], accountType?: unknown) {
  if (roles.includes("admin")) return "/admin/dashboard" as const;
  if (roles.includes("landlord") || accountType === "landlord")
    return "/landlord/dashboard" as const;
  return "/dashboard" as const;
}
