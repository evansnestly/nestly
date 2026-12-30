import { createFileRoute } from "@tanstack/react-router";

import { useStudentDashboard } from "@/hooks/use-student-dashboard";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { DashboardError, DashboardLoading } from "@/components/dashboard/dashboard-loading";
import { PropertyCard } from "@/components/properties/property-card";
import { EmptyProperties } from "@/components/properties/empty-properties";

import { requireTenantArea } from "@/lib/tenant-area";
export const Route = createFileRoute("/_authenticated/recently-viewed")({
  beforeLoad: requireTenantArea,
  head: () => ({
    meta: [
      { title: "Recently viewed homes — NESTLY" },
      {
        name: "description",
        content: "Return to properties you viewed in your private tenant account.",
      },
      { property: "og:title", content: "Recently viewed homes — NESTLY" },
      {
        property: "og:description",
        content: "Return to properties you viewed in your private tenant account.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: RecentlyViewedPage,
});

function RecentlyViewedPage() {
  return (
    <DashboardShell
      title="Recently viewed"
      description="Return to the real property listings you have opened from your tenant account."
    >
      <RecentlyViewedContent />
    </DashboardShell>
  );
}

function RecentlyViewedContent() {
  const { data, isLoading, error } = useStudentDashboard();
  if (isLoading) return <DashboardLoading />;
  if (error || !data) return <DashboardError />;
  if (!data.recentlyViewed.length) {
    return (
      <EmptyProperties
        title="No recently viewed homes"
        description="Open a real property listing and it will appear here. No activity is invented for your account."
      />
    );
  }
  return (
    <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
      {data.recentlyViewed.map((property) => (
        <PropertyCard key={property.id} property={property} />
      ))}
    </div>
  );
}
