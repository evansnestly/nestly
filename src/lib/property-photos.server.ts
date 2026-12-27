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
  const isPublic = (p: Property) =>
    p.moderation_status === "approved" && p.is_published && !p.is_demo;
  if (publicRead && properties.some((p) => !isPublic(p)))
    throw new Error("These photographs are not public.");
  const publicPaths = new Set(
    properties
      .filter(isPublic)
      .flatMap((p) =>
        (p.property_images ?? []).flatMap((image) =>
          image.storage_path ? [image.storage_path] : [],
        ),
      ),
  );
  const privatePaths = paths.filter((path) => !publicPaths.has(path));
  const urls = new Map<string, string>();
  if (publicPaths.size) {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await supabaseAdmin.storage
      .from("property-photos")
      .createSignedUrls([...publicPaths], 3600);
    if (error) throw new Error("Property photographs could not be loaded.");
    for (const item of data ?? [])
      if (item.path && item.signedUrl) urls.set(item.path, item.signedUrl);
  }
  if (privatePaths.length) {
    const { data, error } = await client.storage
      .from("property-photos")
      .createSignedUrls(privatePaths, 3600);
    if (error) throw new Error("Property photographs could not be loaded.");
    for (const item of data ?? [])
      if (item.path && item.signedUrl) urls.set(item.path, item.signedUrl);
  }
  return properties.map((p) => ({
    ...p,
    property_images: (p.property_images ?? []).map((image) => ({
      ...image,
      image_url: image.storage_path ? (urls.get(image.storage_path) ?? "") : image.image_url,
    })),
  }));
}
