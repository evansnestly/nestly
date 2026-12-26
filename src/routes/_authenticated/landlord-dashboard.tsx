import { createFileRoute, redirect } from "@tanstack/react-router";
import { z } from "zod";
import { getMyRoles } from "@/lib/management.functions";
import { ManagementDashboard } from "@/components/management/management-dashboard";
export const Route = createFileRoute("/_authenticated/landlord-dashboard")({
  validateSearch: z.object({
    tab: z.string().optional(),
    page: z.number().optional(),
    status: z.string().optional(),
  }),
  beforeLoad: async () => {
    const roles = await getMyRoles();
    if (!roles.includes("admin") && !roles.includes("landlord"))
      throw redirect({ to: "/dashboard", search: { accessDenied: true } });
  },
  head: () => ({
    meta: [
      { title: "Landlord dashboard — NESTLY" },
      {
        name: "description",
        content: "Private property submissions, photos and tenant enquiries.",
      },
      { property: "og:title", content: "Landlord dashboard — NESTLY" },
      {
        property: "og:description",
        content: "Private property submissions, photos and tenant enquiries.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: LandlordPage,
});
function LandlordPage() {
  const state = Route.useSearch();
  const navigate = Route.useNavigate();
  return (
    <ManagementDashboard
      mode="landlord"
      state={state}
      onState={(s) => void navigate({ to: ".", search: s })}
    />
  );
}
