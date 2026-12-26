import { createFileRoute } from "@tanstack/react-router";
import { InfoCard, InfoPage } from "@/components/layout/info-page";

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { title: "Privacy & safety — NESTLY" },
      {
        name: "description",
        content: "How NESTLY protects tenant information, contact sharing and account data.",
      },
      { property: "og:title", content: "Privacy & safety — NESTLY" },
      {
        property: "og:description",
        content: "How NESTLY protects tenant information, contact sharing and account data.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: PrivacyPage,
});

function PrivacyPage() {
  return (
    <InfoPage
      eyebrow="your data, your choice"
      title="Privacy is part of the home search."
      description="NESTLY collects only the information needed for tenant accounts, saved homes and enquiries."
    >
      <div className="grid gap-5 md:grid-cols-2">
        <InfoCard title="What we collect">
          <p>
            Registration asks for your full name, email, password and whether you are creating a
            tenant or landlord account. A phone number is optional. NESTLY does not ask for your
            university, course, year of study, school ID or residential address.
          </p>
        </InfoCard>
        <InfoCard title="Who can see it">
          <p>
            Your name, email and phone are not publicly displayed. Tenants can access only their own
            private account data. Landlords do not automatically receive registration information.
            Landlord access requests are reviewed before access is granted.
          </p>
        </InfoCard>
        <InfoCard title="Contact sharing">
          <p>
            Each enquiry has separate email and phone sharing choices. If you leave both off, your
            question can still be saved without sharing those details.
          </p>
        </InfoCard>
        <InfoCard title="Security">
          <p>
            Account data is protected by authentication and database row-level security. Password
            recovery uses secure, expiring links or verification codes. Never share a password or
            code in a recovery request.
          </p>
        </InfoCard>
        <InfoCard title="Deletion requests">
          <p>
            You can request account deletion from settings. The request is recorded privately for a
            secure deletion process; it is not an immediate self-destruct action.
          </p>
        </InfoCard>
        <InfoCard title="Property information">
          <p>
            Only real property listings are displayed. Confirm availability and details with the
            property contact before making commitments. NESTLY does not collect rental deposits.
          </p>
        </InfoCard>
      </div>
    </InfoPage>
  );
}
