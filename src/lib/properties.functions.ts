import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { supabase } from "@/integrations/supabase/client";
import type { Property, PropertyFilters } from "@/lib/types";

const filtersSchema = z
  .object({
    q: z.string().max(120).optional(),
    minRent: z.number().positive().optional(),
    maxRent: z.number().positive().optional(),
    type: z.string().max(80).optional(),
    city: z.string().max(80).optional(),
    availability: z.string().max(40).optional(),
    sort: z.string().max(40).optional(),
    limit: z.number().int().positive().max(50).optional(),
  })
  .refine(
    ({ minRent, maxRent }) => minRent === undefined || maxRent === undefined || minRent <= maxRent,
    {
      message: "Minimum rent must not exceed maximum rent.",
    },
  );

export const listProperties = createServerFn({ method: "GET" })
  .inputValidator((data) => filtersSchema.parse(data))
  .handler(async ({ data }): Promise<Property[]> => {
    let query = supabase
      .from("properties")
      .select("*, property_images(id, image_url, alt_text, sort_order, storage_path)")
      .eq("is_published", true)
      .eq("is_demo", false)
      .eq("moderation_status", "approved");

    if (data.q) {
      const term = data.q.replace(/[%,()]/g, " ").trim();
      if (term) {
        query = query.or(
          `title.ilike.%${term}%,city.ilike.%${term}%,neighborhood.ilike.%${term}%,university.ilike.%${term}%`,
        );
      }
    }
    if (data.minRent) query = query.gte("monthly_rent_kes", data.minRent);
    if (data.maxRent) query = query.lte("monthly_rent_kes", data.maxRent);
    if (data.type) query = query.eq("accommodation_type", data.type);
    if (data.city) query = query.eq("city", data.city);
    if (data.availability) query = query.eq("availability", data.availability);

    if (data.sort === "price_asc") query = query.order("monthly_rent_kes", { ascending: true });
    else if (data.sort === "price_desc")
      query = query.order("monthly_rent_kes", { ascending: false });
    else query = query.order("created_at", { ascending: false });

    query = query.order("id", { ascending: true }).limit(data.limit ?? 24);
    const { data: properties, error } = await query;
    if (error) throw new Error("Properties could not be loaded.");
    const { withPropertyPhotos } = await import("./property-photos.server");
    return withPropertyPhotos(supabase, properties ?? [], true);
  });

export const getPropertyBySlug = createServerFn({ method: "GET" })
  .inputValidator((data) => z.object({ slug: z.string().min(1).max(160) }).parse(data))
  .handler(async ({ data }): Promise<Property | null> => {
    const { data: property, error } = await supabase
      .from("properties")
      .select("*, property_images(id, image_url, alt_text, sort_order, storage_path)")
      .eq("slug", data.slug)
      .eq("is_published", true)
      .eq("is_demo", false)
      .eq("moderation_status", "approved")
      .maybeSingle();
    if (error) throw new Error("This property could not be loaded.");
    if (!property) return null;
    const { withPropertyPhotos } = await import("./property-photos.server");
    const home = (await withPropertyPhotos(supabase, [property], true))[0];
    if (!home) return null;
    if (!property.owner_id) return home;
    const contact = await supabase
      .from("landlord_contacts")
      .select("contact_phone, whatsapp_number")
      .eq("user_id", property.owner_id)
      .maybeSingle();
    return { ...home, landlord_contact: contact.data ?? null };
  });
