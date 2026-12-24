import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Building2, Clock3 } from "lucide-react";
import { InfoPage } from "@/components/layout/info-page";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/list-a-house")({
  head: () => ({
    meta: [
      { title: "List a house — NESTLY" },
      {
        name: "description",
        content:
          "NESTLY landlord tools are coming soon. Learn about the future listing experience.",
      },
      { property: "og:title", content: "List a house — NESTLY" },
      {
        property: "og:description",
        content:
          "NESTLY landlord tools are coming soon. Learn about the future listing experience.",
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
      description="Landlord property management is not connected to the backend yet. Preview the dashboard while landlord accounts, listing permissions and media storage are being set up."
    >
      <div className="rounded-3xl border border-border bg-card p-8 text-center sm:p-12">
        <div className="mx-auto grid size-16 place-items-center rounded-3xl bg-primary/15 text-primary">
          <Building2 className="size-8" />
        </div>
        <h2 className="mt-6 text-3xl font-extrabold tracking-tight">
          Landlord tools are being set up.
        </h2>
        <p className="mx-auto mt-4 max-w-xl text-sm leading-7 text-muted-foreground">
          The dashboard preview shows where property listings and enquiries will be managed. Adding,
          editing and publishing properties will be enabled when landlord access is securely
          connected to the NESTLY backend.
        </p>
        <div className="mt-6 inline-flex items-center gap-2 rounded-full bg-secondary px-4 py-2 text-xs font-bold text-muted-foreground">
          <Clock3 className="size-4 text-primary" /> Property management unavailable
        </div>
        <div className="mt-8">
          <Button asChild className="rounded-full">
            <Link to="/landlord-dashboard">
              View dashboard preview <ArrowRight />
            </Link>
          </Button>
        </div>
      </div>
    </InfoPage>
  );
}
