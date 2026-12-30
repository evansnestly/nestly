import { createFileRoute } from "@tanstack/react-router";

import { useStudentDashboard } from "@/hooks/use-student-dashboard";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { DashboardError, DashboardLoading } from "@/components/dashboard/dashboard-loading";
import { PropertyCard } from "@/components/properties/property-card";
import { EmptyProperties } from "@/components/properties/empty-properties";

import { requireTenantArea } from "@/lib/tenant-area";
export const Route = createFileRoute("/_authenticated/saved")({
  beforeLoad: requireTenantArea,
  head: () => ({
    meta: [
      { title: "Saved homes — NESTLY" },
      { name: "description", content: "Your private shortlist of tenant homes on NESTLY." },
      { property: "og:title", content: "Saved homes — NESTLY" },
      { property: "og:description", content: "Your private shortlist of tenant homes on NESTLY." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: SavedPage,
});

function SavedPage() {
  return (
    <DashboardShell
      title="Saved homes"
      description="Your private shortlist. Only you can see the homes you save."
    >
      <SavedContent />
    </DashboardShell>
  );
}

function SavedContent() {
  const { data, isLoading, error } = useStudentDashboard();
  if (isLoading) return <DashboardLoading />;
  if (error || !data) return <DashboardError />;
  return data.savedProperties.length ? (
    <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
      {data.savedProperties.map((property) => (
        <PropertyCard key={property.id} property={property} />
      ))}
    </div>
  ) : (
    <EmptyProperties
      title="Your shortlist is ready when you are"
      description="Browse homes and tap the heart to save the ones you want to compare."
    />
  );
}
