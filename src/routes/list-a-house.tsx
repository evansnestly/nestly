import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Building2, Clock3 } from "lucide-react";
import { InfoPage } from "@/components/layout/info-page";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/list-a-house")({
  head: () => ({
    meta: [
      { title: "List a house — Nestly" },
      {
        name: "description",
        content:
          "Nestly landlord tools are coming soon. Learn about the future listing experience.",
      },
      { property: "og:title", content: "List a house — Nestly" },
      {
        property: "og:description",
        content:
          "Nestly landlord tools are coming soon. Learn about the future listing experience.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ListAHousePage,
});

function ListAHousePage() {
  return (
    <InfoPage
      eyebrow="for property owners"
      title="A better way to meet student tenants is coming."
      description="Landlord registration and property management are not part of this phase. Nestly is preparing that experience for a future release."
    >
      <div className="rounded-3xl border border-border bg-card p-8 text-center sm:p-12">
        <div className="mx-auto grid size-16 place-items-center rounded-3xl bg-primary/15 text-primary">
          <Building2 className="size-8" />
        </div>
        <h2 className="mt-6 text-3xl font-extrabold tracking-tight">
          Landlord tools are coming soon.
        </h2>
        <p className="mx-auto mt-4 max-w-xl text-sm leading-7 text-muted-foreground">
          Future tools will support property advertising, subscriptions and verification workflows.
          For now, students can search available listings and manage their private accounts.
        </p>
        <div className="mt-6 inline-flex items-center gap-2 rounded-full bg-secondary px-4 py-2 text-xs font-bold text-muted-foreground">
          <Clock3 className="size-4 text-primary" /> No landlord accounts in this phase
        </div>
        <div className="mt-8">
          <Button asChild className="rounded-full">
            <Link to="/browse">
              Explore student homes <ArrowRight />
            </Link>
          </Button>
        </div>
      </div>
    </InfoPage>
  );
}
