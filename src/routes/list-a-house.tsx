import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowRight, Building2 } from "lucide-react";
import { InfoPage } from "@/components/layout/info-page";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth-context";
import { useManagementRoles } from "@/hooks/use-management-roles";
import { requestLandlordAccess } from "@/lib/management.functions";
import { supabase } from "@/integrations/supabase/client";
export const Route = createFileRoute("/list-a-house")({
  head: () => ({
    meta: [
      { title: "List a house — NESTLY" },
      {
        name: "description",
        content: "Request landlord access and manage real NESTLY property submissions.",
      },
      { property: "og:title", content: "List a house — NESTLY" },
      {
        property: "og:description",
        content: "Request landlord access and manage real NESTLY property submissions.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ListAHousePage,
});
function ListAHousePage() {
  const { user, loading } = useAuth();
  const roles = useManagementRoles();
  const request = useServerFn(requestLandlordAccess);
  const current = useQuery({
    queryKey: ["landlord-request", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("landlord_access_requests")
        .select("status")
        .eq("user_id", user!.id)
        .maybeSingle();
      if (error) throw new Error("Your request could not be loaded.");
      return data;
    },
  });
  const mutation = useMutation({ mutationFn: () => request(), onSuccess: () => current.refetch() });
  const allowed = roles.data?.some((r) => r === "admin" || r === "landlord");
  return (
    <InfoPage
      eyebrow="for property owners"
      title="Manage your property on NESTLY."
      description="Submit genuine accommodation details and photographs. Approved listings appear publicly; your property management and tenant enquiries stay private."
    >
      <div className="rounded-3xl border border-border bg-card p-8 text-center sm:p-12">
        <Building2 className="mx-auto size-8 text-primary" />
        <h2 className="mt-6 text-3xl font-extrabold">Landlord access</h2>
        <p className="mx-auto mt-4 max-w-xl text-sm leading-7 text-muted-foreground">
          An administrator approves landlord access before you can submit properties. Listings and
          changes are reviewed before publication.
        </p>
        <div className="mt-8">
          {loading || (user && roles.isPending) ? (
            <p role="status">Checking access…</p>
          ) : !user ? (
            <Button asChild className="rounded-full">
              <Link to="/login">
                Sign in to request access <ArrowRight />
              </Link>
            </Button>
          ) : allowed ? (
            <Button asChild className="rounded-full">
              <Link to="/landlord-dashboard">
                Open landlord dashboard <ArrowRight />
              </Link>
            </Button>
          ) : current.data ? (
            <p role="status">Landlord access request: {current.data.status}.</p>
          ) : (
            <Button
              className="rounded-full"
              disabled={mutation.isPending || current.isPending}
              onClick={() => mutation.mutate()}
            >
              {mutation.isPending ? "Requesting…" : "Request landlord access"}
            </Button>
          )}
          {(roles.error || current.error || mutation.error) && (
            <p role="alert" className="mt-4 text-destructive">
              {roles.error?.message ?? current.error?.message ?? mutation.error?.message}
            </p>
          )}
        </div>
      </div>
    </InfoPage>
  );
}
