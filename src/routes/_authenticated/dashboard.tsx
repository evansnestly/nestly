import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Bell, Heart, History, MessageCircle, Search } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { z } from "zod";

import { useAuth } from "@/lib/auth-context";
import { useStudentDashboard } from "@/hooks/use-student-dashboard";
import { propertyListQuery } from "@/lib/property-queries";
import type { PropertyFilters } from "@/lib/types";
import { DashboardSection, DashboardShell } from "@/components/dashboard/dashboard-shell";
import { DashboardError, DashboardLoading } from "@/components/dashboard/dashboard-loading";
import { PropertyCard } from "@/components/properties/property-card";
import { EmptyProperties } from "@/components/properties/empty-properties";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { SavedContent } from "./saved";
import { EnquiriesContent } from "./enquiries";
import { RecentlyViewedContent } from "./recently-viewed";
import { NotificationsContent } from "./notifications";
import { SettingsContent } from "./settings";

const accommodationTypes = [
  "Studio",
  "Bedsitter",
  "One-bedroom",
  "Private room",
  "Shared room",
  "Hostel",
];
const cities = ["Nairobi", "Eldoret", "Kisumu", "Mombasa", "Thika"];

export const Route = createFileRoute("/_authenticated/dashboard")({
  validateSearch: z.object({ accessDenied: z.boolean().optional() }),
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
  const { accessDenied } = Route.useSearch();
  return (
    <DashboardShell
      title="Your NESTLY space"
      description="Search real accommodation and manage your private tenant account in one place."
      continuous
    >
      <DashboardContent accessDenied={accessDenied} />
    </DashboardShell>
  );
}

function DashboardContent({ accessDenied }: { accessDenied?: boolean }) {
  const { user } = useAuth();
  const { data, isLoading, error } = useStudentDashboard();
  if (isLoading) return <DashboardLoading />;
  if (error || !data) return <DashboardError />;
  const name = data.profile?.full_name.split(" ")[0] || user?.email?.split("@")[0] || "there";
  const unread = data.notifications.filter((notification) => !notification.read_at).length;

  return (
    <div className="grid gap-8">
      <section id="overview" className="scroll-mt-24 grid gap-6">
        {accessDenied && (
          <p role="alert" className="rounded-2xl bg-destructive/10 p-4 text-sm text-destructive">
            Access denied. This area is not available for your account.
          </p>
        )}
        <div className="rounded-3xl bg-hero p-6 sm:p-8">
          <p className="font-accent text-4xl text-primary">welcome back</p>
          <h2 className="mt-2 text-3xl font-extrabold tracking-tight">Hi, {name}.</h2>
          <p className="mt-2 max-w-xl text-sm leading-6 text-muted-foreground">
            Your searches, saved homes and enquiries are private to your tenant account.
          </p>
        </div>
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
      </section>

      <section id="find-homes" className="scroll-mt-24">
        <DashboardSection title="Find homes">
          <FindHomesSection />
        </DashboardSection>
      </section>
      <section id="saved-homes" className="scroll-mt-24">
        <DashboardSection title="Saved homes">
          <SavedContent />
        </DashboardSection>
      </section>
      <section id="enquiries" className="scroll-mt-24">
        <DashboardSection title="Enquiries">
          <EnquiriesContent />
        </DashboardSection>
      </section>
      <section id="recently-viewed" className="scroll-mt-24">
        <DashboardSection title="Recently viewed">
          <RecentlyViewedContent />
        </DashboardSection>
      </section>
      <section id="notifications" className="scroll-mt-24">
        <DashboardSection title="Notifications">
          <NotificationsContent />
        </DashboardSection>
      </section>
      <section id="profile-settings" className="scroll-mt-24">
        <DashboardSection title="Profile & settings">
          <SettingsContent />
        </DashboardSection>
      </section>
    </div>
  );
}

function FindHomesSection() {
  const [filters, setFilters] = useState<PropertyFilters>({});
  const [query, setQuery] = useState("");
  const [minimumBudget, setMinimumBudget] = useState("");
  const [maximumBudget, setMaximumBudget] = useState("");
  const [budgetError, setBudgetError] = useState("");
  const { data: properties = [], isPending, error } = useQuery(propertyListQuery(filters));

  const updateFilter = (key: "type" | "city" | "availability" | "sort", value: string) => {
    setFilters((current) => ({
      ...current,
      [key]: value === "all" || (value === "newest" && key !== "sort") ? undefined : value,
    }));
  };
  const submitSearch = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const minRent = minimumBudget ? Number(minimumBudget) : undefined;
    const maxRent = maximumBudget ? Number(maximumBudget) : undefined;
    if (
      (minRent !== undefined && (!Number.isFinite(minRent) || minRent <= 0)) ||
      (maxRent !== undefined && (!Number.isFinite(maxRent) || maxRent <= 0))
    ) {
      setBudgetError("Enter a valid rent range.");
      return;
    }
    if (minRent !== undefined && maxRent !== undefined && minRent > maxRent) {
      setBudgetError("Minimum rent must not exceed maximum rent.");
      return;
    }
    setBudgetError("");
    setFilters((current) => ({
      ...current,
      q: query.trim() || undefined,
      minRent: minRent || undefined,
      maxRent: maxRent || undefined,
    }));
  };
  const clearFilters = () => {
    setQuery("");
    setMinimumBudget("");
    setMaximumBudget("");
    setBudgetError("");
    setFilters({});
  };

  return (
    <>
      <div className="rounded-2xl border border-border bg-background p-4 sm:p-5">
        <form
          onSubmit={submitSearch}
          className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[1.4fr_0.7fr_0.7fr_auto] lg:items-end"
        >
          <div>
            <Label htmlFor="dashboard-home-search">University, city or neighbourhood</Label>
            <Input
              id="dashboard-home-search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search real rental listings"
              className="mt-2 h-11 rounded-2xl bg-surface"
            />
          </div>
          <div>
            <Label htmlFor="dashboard-min-rent">Minimum monthly rent (KSh)</Label>
            <Input
              id="dashboard-min-rent"
              type="number"
              min="1"
              value={minimumBudget}
              onChange={(event) => setMinimumBudget(event.target.value)}
              placeholder="No minimum"
              className="mt-2 h-11 rounded-2xl bg-surface"
            />
          </div>
          <div>
            <Label htmlFor="dashboard-max-rent">Maximum monthly rent (KSh)</Label>
            <Input
              id="dashboard-max-rent"
              type="number"
              min="1"
              value={maximumBudget}
              onChange={(event) => setMaximumBudget(event.target.value)}
              placeholder="No maximum"
              className="mt-2 h-11 rounded-2xl bg-surface"
            />
          </div>
          <Button type="submit" className="h-11 rounded-2xl">
            <Search /> Search homes
          </Button>
        </form>
        {budgetError && (
          <p role="alert" className="mt-3 text-sm text-destructive">
            {budgetError}
          </p>
        )}
        <div className="mt-5 grid gap-3 border-t border-border pt-5 sm:grid-cols-2 lg:grid-cols-5">
          <FilterSelect
            label="Type"
            value={filters.type ?? "all"}
            options={accommodationTypes}
            onChange={(value) => updateFilter("type", value)}
          />
          <FilterSelect
            label="Location"
            value={filters.city ?? "all"}
            options={cities}
            onChange={(value) => updateFilter("city", value)}
          />
          <FilterSelect
            label="Availability"
            value={filters.availability ?? "all"}
            options={["available", "limited"]}
            onChange={(value) => updateFilter("availability", value)}
          />
          <div>
            <Label htmlFor="dashboard-sort">Sort by</Label>
            <Select
              value={filters.sort ?? "newest"}
              onValueChange={(value) => updateFilter("sort", value)}
            >
              <SelectTrigger id="dashboard-sort" className="mt-2 h-11 rounded-2xl bg-surface">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="newest">Recently added</SelectItem>
                <SelectItem value="price_asc">Price: low to high</SelectItem>
                <SelectItem value="price_desc">Price: high to low</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Button
            type="button"
            variant="ghost"
            onClick={clearFilters}
            className="mt-auto h-11 rounded-2xl text-muted-foreground"
          >
            Clear filters
          </Button>
        </div>
      </div>
      <p className="mt-5 text-sm text-muted-foreground" aria-live="polite">
        <span className="font-extrabold text-foreground">{properties.length}</span>{" "}
        {properties.length === 1 ? "home" : "homes"} found
      </p>
      {isPending ? (
        <DashboardLoading />
      ) : error ? (
        <DashboardError message="Properties could not be loaded. Please try again." />
      ) : properties.length ? (
        <div className="mt-5 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {properties.map((property) => (
            <PropertyCard key={property.id} property={property} />
          ))}
        </div>
      ) : (
        <div className="mt-5">
          <EmptyProperties />
        </div>
      )}
    </>
  );
}

function FilterSelect({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: string[];
  onChange: (value: string) => void;
}) {
  return (
    <div>
      <Label>{label}</Label>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger className="mt-2 h-11 rounded-2xl bg-surface">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All {label.toLowerCase()}s</SelectItem>
          {options.map((option) => (
            <SelectItem key={option} value={option}>
              {option === "available" ? "Available" : option === "limited" ? "Limited" : option}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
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
