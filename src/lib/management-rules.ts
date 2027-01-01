import { z } from "zod";
import { normalizePhone } from "./format";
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
/** Listings go live as soon as a landlord saves them; no administrator approval. */
export const liveListingState = { moderation_status: "approved", is_published: true } as const;
export function canManageProperty(roles: string[], userId: string, ownerId: string | null) {
  return roles.includes("admin") || (roles.includes("landlord") && userId === ownerId);
}
export function canEnterManagement(roles: string[], mode: "admin" | "landlord") {
  return mode === "admin"
    ? roles.includes("admin")
    : roles.includes("landlord") || roles.includes("admin");
}

const optionalPhone = z
  .string()
  .trim()
  .max(30)
  .transform((value) => (value ? normalizePhone(value) : null))
  .refine((value) => value === null || /^\+\d{9,15}$/.test(value), {
    message: "Enter a valid phone number, for example 0712 345 678.",
  });
/** Numbers a landlord chooses to show on their own listings; either may be left empty. */
export const landlordContactSchema = z.object({
  contact_phone: optionalPhone,
  whatsapp_number: optionalPhone,
});
/** WhatsApp chat links take the number as digits only, without the leading +. */
export function whatsappLink(number: string) {
  return `https://wa.me/${number.replace(/\D/g, "")}`;
}
