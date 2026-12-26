import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import type { Property } from "@/lib/types";

export async function withPropertyPhotos(
  client: SupabaseClient<Database>,
  properties: Property[],
  publicRead = false,
): Promise<Property[]> {
  const paths = [
    ...new Set(
      properties.flatMap((p) =>
        (p.property_images ?? []).flatMap((image) =>
          image.storage_path ? [image.storage_path] : [],
        ),
      ),
    ),
  ];
  if (!paths.length) return properties;
  let signingClient = client;
  if (publicRead) {
    if (properties.some((p) => p.moderation_status !== "approved" || !p.is_published || p.is_demo))
      throw new Error("These photographs are not public.");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    signingClient = supabaseAdmin;
  }
  const { data, error } = await signingClient.storage
    .from("property-photos")
    .createSignedUrls(paths, 3600);
  if (error) throw new Error("Property photographs could not be loaded.");
  const urls = new Map((data ?? []).map((item) => [item.path, item.signedUrl]));
  return properties.map((p) => ({
    ...p,
    property_images: (p.property_images ?? []).map((image) => ({
      ...image,
      image_url: image.storage_path ? (urls.get(image.storage_path) ?? "") : image.image_url,
    })),
  }));
}
