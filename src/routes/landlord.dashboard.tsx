import { createFileRoute, redirect } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { ManagementDashboard } from "@/components/management/management-dashboard";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { getMyLandlordRequest, getMyRoles } from "@/lib/management.functions";
import { useAuth } from "@/lib/auth-context";

const searchSchema = z.object({
  tab: z.string().optional(),
  page: z.number().optional(),
  propertiesPage: z.number().optional(),
  enquiriesPage: z.number().optional(),
  usersPage: z.number().optional(),
  status: z.string().optional(),
  accessDenied: z.boolean().optional(),
});

export const Route = createFileRoute("/landlord/dashboard")({
  ssr: false,
  validateSearch: searchSchema,
  beforeLoad: async ({ location }) => {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user)
      throw redirect({ to: "/login", search: { redirectTo: location.href } });

    const roles = await getMyRoles();
    if (roles.includes("landlord") || roles.includes("admin")) return { hasManagementAccess: true };
    if (data.user.user_metadata.account_type === "landlord") return { hasManagementAccess: false };

    throw redirect({ to: "/dashboard", search: { accessDenied: true } });
  },
  head: () => ({
    meta: [
      { title: "Landlord dashboard — NESTLY" },
      { name: "description", content: "Private property submissions, photos and enquiries." },
      { property: "og:title", content: "Landlord dashboard — NESTLY" },
      {
        property: "og:description",
        content: "Private property submissions, photos and enquiries.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: LandlordPage,
});

function LandlordPage() {
  const { hasManagementAccess } = Route.useRouteContext();
  const state = Route.useSearch();
  const navigate = Route.useNavigate();
  if (!hasManagementAccess) return <LandlordAccessPending accessDenied={state.accessDenied} />;
  return (
    <ManagementDashboard
      mode="landlord"
      state={state}
      onState={(nextState) => void navigate({ to: ".", search: nextState })}
    />
  );
}

function LandlordAccessPending({ accessDenied }: { accessDenied?: boolean }) {
  const { user } = useAuth();
  const getRequest = useServerFn(getMyLandlordRequest);
  const request = useQuery({
    queryKey: ["landlord-access-request", user?.id],
    queryFn: () => getRequest(),
    enabled: Boolean(user),
    retry: false,
  });

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <main className="mx-auto max-w-3xl px-5 py-16 sm:px-8">
        <div className="rounded-3xl border border-border bg-card p-8">
          <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-primary">
            Landlord access
          </p>
          <h1 className="mt-3 text-3xl font-extrabold">Your request is under review</h1>
          {accessDenied && (
            <p
              role="alert"
              className="mt-4 rounded-2xl bg-destructive/10 p-4 text-sm text-destructive"
            >
              Access denied. This area is not available for your account.
            </p>
          )}
          {request.isPending ? (
            <p role="status" className="mt-4 text-sm text-muted-foreground">
              Checking your landlord request…
            </p>
          ) : request.error ? (
            <p role="alert" className="mt-4 text-sm text-destructive">
              {request.error.message}
            </p>
          ) : (
            <p className="mt-4 text-sm leading-7 text-muted-foreground">
              {request.data === "rejected"
                ? "Your landlord access request was not approved. Contact NESTLY for assistance."
                : request.data === "pending"
                  ? "Your landlord access request has been received. Management tools will be available after approval."
                  : "Your landlord account is saved, but an access request could not be found. Sign in again or contact NESTLY for help."}
            </p>
          )}
          <Button asChild className="mt-6 rounded-full">
            <a href="/dashboard">Open tenant dashboard</a>
          </Button>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
