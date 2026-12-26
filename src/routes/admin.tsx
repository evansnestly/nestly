import { createFileRoute, redirect } from "@tanstack/react-router";

import { supabase } from "@/integrations/supabase/client";
import { getMyRoles } from "@/lib/management.functions";
import { dashboardForAccount } from "@/lib/management-rules";

export const Route = createFileRoute("/admin")({
  ssr: false,
  beforeLoad: async ({ location }) => {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user)
      throw redirect({ to: "/login", search: { redirectTo: location.href } });

    const roles = await getMyRoles();
    if (!roles.includes("admin")) {
      const destination = dashboardForAccount(roles, data.user.user_metadata.account_type);
      if (destination === "/landlord/dashboard")
        throw redirect({ to: destination, search: { accessDenied: true } });
      throw redirect({ to: "/dashboard", search: { accessDenied: true } });
    }

    throw redirect({ to: "/admin/dashboard" });
  },
});
