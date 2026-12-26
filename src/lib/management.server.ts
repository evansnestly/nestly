import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { canEnterManagement } from "./management-rules";
export async function managementRoles(client: SupabaseClient<Database>, userId: string) {
  const { data, error } = await client.from("user_roles").select("role").eq("user_id", userId);
  if (error) throw new Error("Your access could not be verified.");
  return (data ?? []).map((r) => r.role);
}
export async function requireManagement(
  client: SupabaseClient<Database>,
  userId: string,
  mode: "admin" | "landlord",
) {
  const roles = await managementRoles(client, userId);
  if (!canEnterManagement(roles, mode))
    throw new Error("You do not have permission to access this dashboard.");
  return roles;
}
