import { createFileRoute } from "@tanstack/react-router";
import { InfoCard, InfoPage } from "@/components/layout/info-page";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About NESTLY" },
      {
        name: "description",
        content: "NESTLY is building a clearer, more private tenant housing experience for Kenya.",
      },
      { property: "og:title", content: "About NESTLY" },
      {
        property: "og:description",
        content: "NESTLY is building a clearer, more private tenant housing experience for Kenya.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AboutPage,
});

function AboutPage() {
  return (
    <InfoPage
      eyebrow="why NESTLY"
      title="A better beginning for tenant living."
      description="NESTLY is a Kenyan rental accommodation marketplace built around clear discovery, useful details and respect for tenant privacy."
    >
      <div className="grid gap-5 md:grid-cols-3">
        <InfoCard title="Clear from the start">
          <p>
            Compare monthly rent, accommodation type, location, availability and study-friendly
            amenities without unnecessary noise.
          </p>
        </InfoCard>
        <InfoCard title="Private by default">
          <p>
            Your personal information is not public. You decide whether an enquiry includes your
            email or phone number.
          </p>
        </InfoCard>
        <InfoCard title="Built to grow">
          <p>
            This phase focuses on tenants. Landlord tools are available to approved accounts;
            subscriptions, payments and verification workflows are not currently offered.
          </p>
        </InfoCard>
      </div>
      <div className="mt-8 rounded-3xl bg-hero p-8 sm:p-10">
        <p className="font-accent text-4xl text-primary">our promise</p>
        <h2 className="mt-2 max-w-2xl text-3xl font-extrabold tracking-tight">
          Less pressure. More informed choices.
        </h2>
        <p className="mt-4 max-w-2xl text-sm leading-7 text-muted-foreground">
          NESTLY displays only real property listings. When no homes are available, we say so
          clearly rather than fill your search with invented offers.
        </p>
      </div>
    </InfoPage>
  );
}
