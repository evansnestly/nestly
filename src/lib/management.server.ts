import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { canEnterManagement } from "./management-rules";
export async function managementRoles(client: SupabaseClient<Database>, userId: string) {
  const [admin, landlord] = await Promise.all([
    client.rpc("has_role", { _user_id: userId, _role: "admin" }),
    client.rpc("has_role", { _user_id: userId, _role: "landlord" }),
  ]);
  if (admin.error || landlord.error) throw new Error("Your access could not be verified.");
  return [
    ...(admin.data ? ["admin" as const] : []),
    ...(landlord.data ? ["landlord" as const] : []),
  ];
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
