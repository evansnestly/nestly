import type { Database } from "@/integrations/supabase/types";

export type Property = Database["public"]["Tables"]["properties"]["Row"] & {
  property_images?: Pick<
    Database["public"]["Tables"]["property_images"]["Row"],
    "id" | "image_url" | "alt_text" | "sort_order" | "storage_path"
  >[];
  landlord_contact?: { contact_phone: string | null; whatsapp_number: string | null } | null;
};
export type Profile = Database["public"]["Tables"]["profiles"]["Row"];
export type StudentNotification = Database["public"]["Tables"]["notifications"]["Row"];

export interface PropertyFilters {
  q?: string | undefined;
  minRent?: number | undefined;
  maxRent?: number | undefined;
  type?: string | undefined;
  city?: string | undefined;
  availability?: string | undefined;
  sort?: string | undefined;
  limit?: number | undefined;
}

export interface StudentEnquiry {
  id: string;
  message: string;
  status: string;
  created_at: string;
  share_email: boolean;
  share_phone: boolean;
  property: { title: string; slug: string } | null;
}

export interface StudentDashboard {
  profile: Profile | null;
  savedProperties: Property[];
  recentlyViewed: Property[];
  enquiries: StudentEnquiry[];
  recommended: Property[];
  notifications: StudentNotification[];
}
