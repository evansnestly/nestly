import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowUpRight, Mail, MessageCircle, Phone } from "lucide-react";

import { useStudentDashboard } from "@/hooks/use-student-dashboard";
import { formatDateTime } from "@/lib/format";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { DashboardError, DashboardLoading } from "@/components/dashboard/dashboard-loading";
import { EmptyProperties } from "@/components/properties/empty-properties";

import { requireTenantArea } from "@/lib/tenant-area";
export const Route = createFileRoute("/_authenticated/enquiries")({
  beforeLoad: requireTenantArea,
  head: () => ({
    meta: [
      { title: "Your enquiries — NESTLY" },
      {
        name: "description",
        content: "Review your private property enquiries and contact-sharing choices.",
      },
      { property: "og:title", content: "Your enquiries — NESTLY" },
      {
        property: "og:description",
        content: "Review your private property enquiries and contact-sharing choices.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: EnquiriesPage,
});

function EnquiriesPage() {
  return (
    <DashboardShell
      title="Your enquiries"
      description="Every question you have sent, with a clear record of what you chose to share."
    >
      <EnquiriesContent />
    </DashboardShell>
  );
}

function EnquiriesContent() {
  const { data, isLoading, error } = useStudentDashboard();
  if (isLoading) return <DashboardLoading />;
  if (error || !data) return <DashboardError />;
  if (!data.enquiries.length)
    return (
      <EmptyProperties
        title="No enquiries yet"
        description="Open a listed home and ask a question. Your enquiry will be saved here."
      />
    );
  return (
    <div className="grid gap-4">
      {data.enquiries.map((enquiry) => (
        <article key={enquiry.id} className="rounded-3xl border border-border bg-card p-5 sm:p-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-primary">
                {enquiry.status}
              </p>
              <h2 className="mt-2 text-xl font-extrabold">
                {enquiry.property?.title ?? "NESTLY property"}
              </h2>
              <p className="mt-1 text-xs text-muted-foreground">
                {formatDateTime(enquiry.created_at)}
              </p>
            </div>
            {enquiry.property && (
              <Link
                to="/properties/$slug"
                params={{ slug: enquiry.property.slug }}
                className="inline-flex items-center gap-1 text-sm font-bold text-primary"
              >
                Open home <ArrowUpRight className="size-4" />
              </Link>
            )}
          </div>
          <p className="mt-5 rounded-2xl bg-secondary p-4 text-sm leading-6 text-muted-foreground">
            {enquiry.message}
          </p>
          <div className="mt-4 flex flex-wrap gap-3 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <Mail className="size-3.5 text-primary" /> Email{" "}
              {enquiry.share_email ? "shared" : "not shared"}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Phone className="size-3.5 text-primary" /> Phone{" "}
              {enquiry.share_phone ? "shared" : "not shared"}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <MessageCircle className="size-3.5 text-primary" /> Private enquiry
            </span>
          </div>
        </article>
      ))}
    </div>
  );
}
