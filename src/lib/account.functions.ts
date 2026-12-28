import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const registerLandlordAccount = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { error } = await context.supabase.from("user_roles").insert({
      user_id: context.userId,
      role: "landlord",
    });
    if (error && error.code !== "23505")
      throw new Error("Your landlord account could not be set up. Please try again.");
    return { ok: true };
  });
