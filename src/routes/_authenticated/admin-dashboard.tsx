import { createFileRoute, redirect } from "@tanstack/react-router";
import { z } from "zod";
import { getMyRoles } from "@/lib/management.functions";
import { supabase } from "@/integrations/supabase/client";
import { dashboardForAccount } from "@/lib/management-rules";
import { ManagementDashboard } from "@/components/management/management-dashboard";
export const Route = createFileRoute("/_authenticated/admin-dashboard")({
  validateSearch: z.object({
    tab: z.string().optional(),
    page: z.number().optional(),
    status: z.string().optional(),
  }),
  beforeLoad: async () => {
    const roles = await getMyRoles();
    if (!roles.includes("admin")) {
      const { data } = await supabase.auth.getUser();
      const destination = dashboardForAccount(roles, data.user?.user_metadata.account_type);
      if (destination === "/landlord/dashboard")
        throw redirect({ to: destination, search: { accessDenied: true } });
      throw redirect({ to: "/dashboard", search: { accessDenied: true } });
    }
  },
  head: () => ({
    meta: [
      { title: "Admin dashboard — NESTLY" },
      { name: "description", content: "Private NESTLY platform administration." },
      { property: "og:title", content: "Admin dashboard — NESTLY" },
      { property: "og:description", content: "Private NESTLY platform administration." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminPage,
});
function AdminPage() {
  const state = Route.useSearch();
  const navigate = Route.useNavigate();
  return (
    <ManagementDashboard
      mode="admin"
      state={state}
      onState={(s) => void navigate({ to: ".", search: s })}
    />
  );
}
