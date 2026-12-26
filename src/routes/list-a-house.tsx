import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Building2, Clock3 } from "lucide-react";
import { InfoPage } from "@/components/layout/info-page";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth-context";

export const Route = createFileRoute("/list-a-house")({
  head: () => ({
    meta: [
      { title: "List a house — NESTLY" },
      {
        name: "description",
        content: "Manage NESTLY property listings and tenant enquiries from a landlord account.",
      },
      { property: "og:title", content: "List a house — NESTLY" },
      {
        property: "og:description",
        content: "Manage NESTLY property listings and tenant enquiries from a landlord account.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ListAHousePage,
});

function ListAHousePage() {
  const { user } = useAuth();
  return (
    <InfoPage
      eyebrow="for property owners"
      title="Manage properties and meet tenants."
      description="NESTLY landlords can submit listings, manage photographs and respond to tenant enquiries from their private dashboard."
    >
      <div className="rounded-3xl border border-border bg-card p-8 text-center sm:p-12">
        <div className="mx-auto grid size-16 place-items-center rounded-3xl bg-primary/15 text-primary">
          <Building2 className="size-8" />
        </div>
        <h2 className="mt-6 text-3xl font-extrabold tracking-tight">Your landlord workspace</h2>
        <p className="mx-auto mt-4 max-w-xl text-sm leading-7 text-muted-foreground">
          Submit properties for review, add approved photographs and manage enquiries in one secure
          workspace. Landlord access must be granted to your account first.
        </p>
        <div className="mt-6 inline-flex items-center gap-2 rounded-full bg-secondary px-4 py-2 text-xs font-bold text-muted-foreground">
          <Clock3 className="size-4 text-primary" /> Role-based access required
        </div>
        <div className="mt-8">
          <Button asChild className="rounded-full">
            {user ? (
              <Link to="/landlord/dashboard">
                Open landlord dashboard <ArrowRight />
              </Link>
            ) : (
              <Link to="/register" search={{ accountType: "landlord" }}>
                Create a landlord account <ArrowRight />
              </Link>
            )}
          </Button>
        </div>
      </div>
    </InfoPage>
  );
}
