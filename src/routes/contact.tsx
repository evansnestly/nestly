import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, LifeBuoy, MessageCircle, ShieldCheck } from "lucide-react";
import { InfoCard, InfoPage } from "@/components/layout/info-page";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/contact")({
  head: () => ({
    meta: [
      { title: "Contact Nestly" },
      {
        name: "description",
        content: "Find account recovery and property enquiry support on Nestly.",
      },
      { property: "og:title", content: "Contact Nestly" },
      {
        property: "og:description",
        content: "Find account recovery and property enquiry support on Nestly.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ContactPage,
});

function ContactPage() {
  return (
    <InfoPage
      eyebrow="we can help"
      title="The right place for your question."
      description="Use the secure account recovery process for sign-in help, or open a property to send a private enquiry."
    >
      <div className="grid gap-5 md:grid-cols-3">
        <InfoCard title="Account recovery">
          <LifeBuoy className="mb-3 size-6 text-primary" />
          <p>
            Forgot your email or cannot access your account? Submit a private request without
            revealing your registered email.
          </p>
          <Button asChild variant="outline" className="mt-5 rounded-full">
            <Link to="/forgot-email">
              Recover account <ArrowRight />
            </Link>
          </Button>
        </InfoCard>
        <InfoCard title="Property questions">
          <MessageCircle className="mb-3 size-6 text-primary" />
          <p>
            Every demonstration property has an enquiry option. Sign in and choose which contact
            details to share.
          </p>
          <Button asChild variant="outline" className="mt-5 rounded-full">
            <Link to="/browse">
              Browse homes <ArrowRight />
            </Link>
          </Button>
        </InfoCard>
        <InfoCard title="Privacy questions">
          <ShieldCheck className="mb-3 size-6 text-primary" />
          <p>Read how Nestly handles student data, contact sharing and deletion requests.</p>
          <Button asChild variant="outline" className="mt-5 rounded-full">
            <Link to="/privacy">
              Read privacy notice <ArrowRight />
            </Link>
          </Button>
        </InfoCard>
      </div>
    </InfoPage>
  );
}
