import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowRight, Building2 } from "lucide-react";
import { InfoPage } from "@/components/layout/info-page";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth-context";
import { useManagementRoles } from "@/hooks/use-management-roles";
import { registerLandlordAccount } from "@/lib/account.functions";
export const Route = createFileRoute("/list-a-house")({
  head: () => ({
    meta: [
      { title: "List a house — NESTLY" },
      {
        name: "description",
        content: "Sign in or create a landlord account to manage real NESTLY property submissions.",
      },
      { property: "og:title", content: "List a house — NESTLY" },
      {
        property: "og:description",
        content: "Sign in or create a landlord account to manage real NESTLY property submissions.",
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
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const registerLandlord = useServerFn(registerLandlordAccount);
  const mutation = useMutation({
    mutationFn: () => registerLandlord(),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["my-roles", user?.id] });
      await navigate({ to: "/landlord-dashboard" });
    },
  });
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
          Create or sign in to a landlord account to submit genuine accommodation details and
          photographs. Listings and changes are reviewed before publication.
        </p>
        <div className="mt-8">
          {loading || (user && roles.isPending) ? (
            <p role="status">Checking access…</p>
          ) : !user ? (
            <Button asChild className="rounded-full">
              <Link to="/register" search={{ accountType: "landlord" }}>
                Create a landlord account <ArrowRight />
              </Link>
            </Button>
          ) : allowed ? (
            <Button asChild className="rounded-full">
              <Link to="/landlord-dashboard">
                Open landlord dashboard <ArrowRight />
              </Link>
            </Button>
          ) : (
            <Button
              className="rounded-full"
              disabled={mutation.isPending}
              onClick={() => mutation.mutate()}
            >
              {mutation.isPending ? "Opening dashboard…" : "Continue as a landlord"}
            </Button>
          )}
          {(roles.error || mutation.error) && (
            <p role="alert" className="mt-4 text-destructive">
              {roles.error?.message ?? mutation.error?.message}
            </p>
          )}
        </div>
      </div>
    </InfoPage>
  );
}
