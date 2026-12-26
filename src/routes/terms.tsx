import { createFileRoute } from "@tanstack/react-router";
import { InfoCard, InfoPage } from "@/components/layout/info-page";

export const Route = createFileRoute("/terms")({
  head: () => ({
    meta: [
      { title: "Terms and Conditions — NESTLY" },
      { name: "description", content: "Using NESTLY rental accommodation and private enquiries." },
      { property: "og:title", content: "Terms and Conditions — NESTLY" },
      {
        property: "og:description",
        content: "Using NESTLY rental accommodation and private enquiries.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: TermsPage,
});
function TermsPage() {
  return (
    <InfoPage
      eyebrow="using NESTLY"
      title="Terms and Conditions"
      description="Platform guidelines. Formal legal terms are awaiting approval by the NESTLY owner."
    >
      <div className="grid gap-5 md:grid-cols-2">
        <InfoCard title="Accommodation discovery">
          <p>
            NESTLY helps you explore property information and contact property owners. Confirm
            prices, availability and rental conditions with the owner before committing.
          </p>
        </InfoCard>
        <InfoCard title="Your account">
          <p>
            Keep your account details accurate and your password private. Use enquiries respectfully
            and choose which contact details to share.
          </p>
        </InfoCard>
        <InfoCard title="Payments">
          <p>
            NESTLY does not collect rental deposits. Listing a deposit amount is information, not a
            payment request from NESTLY.
          </p>
        </InfoCard>
        <InfoCard title="Privacy and support">
          <p>
            Your personal account information is private. Use the Privacy Policy and Help &amp;
            Support links for privacy information and account recovery.
          </p>
        </InfoCard>
      </div>
    </InfoPage>
  );
}
