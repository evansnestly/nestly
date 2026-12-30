import { useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight, Bell, Heart, History, MessageCircle, Search } from "lucide-react";

import { useAuth } from "@/lib/auth-context";
import { useStudentDashboard } from "@/hooks/use-student-dashboard";
import { DashboardSection, DashboardShell } from "@/components/dashboard/dashboard-shell";
import { DashboardError, DashboardLoading } from "@/components/dashboard/dashboard-loading";
import { PropertyCard } from "@/components/properties/property-card";
import { EmptyProperties } from "@/components/properties/empty-properties";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { requireTenantArea } from "@/lib/tenant-area";
export const Route = createFileRoute("/_authenticated/dashboard")({
  beforeLoad: requireTenantArea,
  head: () => ({
    meta: [
      { title: "Your tenant dashboard — NESTLY" },
      {
        name: "description",
        content: "Your saved homes, recent views, notifications and private enquiries on NESTLY.",
      },
      { property: "og:title", content: "Your tenant dashboard — NESTLY" },
      {
        property: "og:description",
        content: "Your saved homes, recent views, notifications and private enquiries on NESTLY.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: DashboardPage,
});

function DashboardPage() {
  return (
    <DashboardShell
      title="Your NESTLY space"
      description="Search real accommodation and manage your private tenant account in one place."
    >
      <DashboardContent />
    </DashboardShell>
  );
}

function DashboardContent() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const { data, isLoading, error } = useStudentDashboard();
  if (isLoading) return <DashboardLoading />;
  if (error || !data) return <DashboardError />;
  const name = data.profile?.full_name.split(" ")[0] || user?.email?.split("@")[0] || "there";
  const unread = data.notifications.filter((notification) => !notification.read_at).length;

  const submitSearch = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void navigate({ to: "/browse", search: query.trim() ? { q: query.trim() } : {} });
  };

  return (
    <div className="grid gap-6">
      <div className="rounded-3xl bg-hero p-6 sm:p-8">
        <p className="font-accent text-4xl text-primary">welcome back</p>
        <h2 className="mt-2 text-3xl font-extrabold tracking-tight">Hi, {name}.</h2>
        <p className="mt-2 max-w-xl text-sm leading-6 text-muted-foreground">
          Your searches, saved homes and enquiries are private to your tenant account.
        </p>
      </div>

      <DashboardSection
        title="Find accommodation"
        action={
          <Button asChild variant="ghost" size="sm" className="rounded-full">
            <Link to="/browse">
              All filters <ArrowRight />
            </Link>
          </Button>
        }
      >
        <form onSubmit={submitSearch} className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
          <div>
            <Label htmlFor="dashboard-property-search">University, city or neighbourhood</Label>
            <Input
              id="dashboard-property-search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search real property listings"
              className="mt-2 h-11 rounded-2xl bg-surface"
            />
          </div>
          <Button type="submit" className="h-11 rounded-2xl">
            <Search /> Search homes
          </Button>
        </form>
      </DashboardSection>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat
          icon={<Heart />}
          label="Saved homes"
          value={data.savedProperties.length}
          to="/saved"
        />
        <Stat
          icon={<History />}
          label="Recently viewed"
          value={data.recentlyViewed.length}
          to="/recently-viewed"
        />
        <Stat
          icon={<MessageCircle />}
          label="Enquiries"
          value={data.enquiries.length}
          to="/enquiries"
        />
        <Stat icon={<Bell />} label="Unread updates" value={unread} to="/notifications" />
      </div>

      <DashboardSection
        title="Latest property listings"
        action={
          <Button asChild variant="ghost" size="sm" className="rounded-full">
            <Link to="/browse">
              See all <ArrowRight />
            </Link>
          </Button>
        }
      >
        {data.recommended.length ? (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {data.recommended.map((property) => (
              <PropertyCard key={property.id} property={property} />
            ))}
          </div>
        ) : (
          <EmptyProperties
            title="No properties listed yet"
            description="Real accommodation listings will appear here when they are added to NESTLY."
          />
        )}
      </DashboardSection>

      <div className="grid gap-6 lg:grid-cols-2">
        <DashboardSection
          title="Recently viewed"
          action={
            <Link to="/recently-viewed" className="text-xs font-bold text-primary">
              View all
            </Link>
          }
        >
          {data.recentlyViewed.length ? (
            <div className="grid gap-3">
              {data.recentlyViewed.slice(0, 4).map((property) => (
                <PropertyLink key={property.id} property={property} />
              ))}
            </div>
          ) : (
            <p className="text-sm leading-6 text-muted-foreground">
              Real homes you open will appear here for easy return visits.
            </p>
          )}
        </DashboardSection>
        <DashboardSection
          title="Your shortlist"
          action={
            <Link to="/saved" className="text-xs font-bold text-primary">
              View all
            </Link>
          }
        >
          {data.savedProperties.length ? (
            <div className="grid gap-3">
              {data.savedProperties.slice(0, 4).map((property) => (
                <PropertyLink key={property.id} property={property} saved />
              ))}
            </div>
          ) : (
            <div>
              <p className="text-sm leading-6 text-muted-foreground">
                Tap the heart on any real listing to build your private shortlist.
              </p>
              <Button asChild variant="outline" className="mt-4 rounded-full">
                <Link to="/browse">Find a home</Link>
              </Button>
            </div>
          )}
        </DashboardSection>
      </div>
    </div>
  );
}

function PropertyLink({
  property,
  saved = false,
}: {
  property: import("@/lib/types").Property;
  saved?: boolean;
}) {
  return (
    <Link
      to="/properties/$slug"
      params={{ slug: property.slug }}
      className="flex items-center justify-between gap-3 rounded-2xl bg-secondary p-4 hover:bg-accent"
    >
      <div className="min-w-0">
        <p className="truncate font-bold">{property.title}</p>
        <p className="mt-1 text-xs text-muted-foreground">
          {property.city} · {property.accommodation_type}
        </p>
      </div>
      {saved ? (
        <Heart className="size-4 shrink-0 fill-primary text-primary" />
      ) : (
        <ArrowRight className="size-4 shrink-0 text-primary" />
      )}
    </Link>
  );
}

function Stat({
  icon,
  label,
  value,
  to,
}: {
  icon: React.ReactNode;
  label: string;
  value: number;
  to: string;
}) {
  return (
    <Link
      to={to}
      className="rounded-3xl border border-border bg-card p-5 transition-colors hover:bg-secondary"
    >
      <div className="flex items-center justify-between">
        <span className="grid size-10 place-items-center rounded-2xl bg-primary/15 text-primary [&_svg]:size-5">
          {icon}
        </span>
        <span className="text-3xl font-extrabold">{value}</span>
      </div>
      <p className="mt-4 text-sm font-bold text-muted-foreground">{label}</p>
    </Link>
  );
}
