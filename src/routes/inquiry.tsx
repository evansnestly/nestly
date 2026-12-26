import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, MessageCircle } from "lucide-react";

import { InfoPage } from "@/components/layout/info-page";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/inquiry")({
  head: () => ({
    meta: [
      { title: "Send an inquiry — NESTLY" },
      {
        name: "description",
        content: "Get ready to contact NESTLY about accommodation and platform questions.",
      },
    ],
  }),
  component: InquiryPage,
});

function InquiryPage() {
  return (
    <InfoPage
      eyebrow="send inquiry"
      title="Ask about a property you are interested in."
      description="Choose a real listing to review the details and submit a private enquiry through NESTLY."
    >
      <div className="rounded-3xl border border-border bg-card p-8 sm:p-10">
        <div className="grid size-12 place-items-center rounded-2xl bg-primary/15 text-primary">
          <MessageCircle className="size-6" />
        </div>
        <h2 className="mt-5 text-2xl font-extrabold">Send an enquiry from a property listing</h2>
        <p className="mt-3 max-w-2xl text-sm leading-7 text-muted-foreground">
          Property enquiries include your question and any contact details you choose to share.
          Browse a listing to confirm its details before contacting the landlord.
        </p>
        <Button asChild className="mt-6 rounded-full">
          <Link to="/accommodation">
            Explore accommodation <ArrowRight />
          </Link>
        </Button>
      </div>
    </InfoPage>
  );
}
