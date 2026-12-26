import { createFileRoute, redirect } from "@tanstack/react-router";
import { z } from "zod";

import { ManagementDashboard } from "@/components/management/management-dashboard";
import { supabase } from "@/integrations/supabase/client";
import { getMyRoles } from "@/lib/management.functions";
import { dashboardForAccount } from "@/lib/management-rules";

const searchSchema = z.object({
  tab: z.string().optional(),
  page: z.number().optional(),
  propertiesPage: z.number().optional(),
  enquiriesPage: z.number().optional(),
  usersPage: z.number().optional(),
  status: z.string().optional(),
});

export const Route = createFileRoute("/admin/dashboard")({
  ssr: false,
  validateSearch: searchSchema,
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
      onState={(nextState) => void navigate({ to: ".", search: nextState })}
    />
  );
}
