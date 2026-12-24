import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { RotateCcw, Search, SlidersHorizontal } from "lucide-react";
import { z } from "zod";

import { propertyListQuery } from "@/lib/property-queries";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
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

const searchSchema = z.object({
  q: z.string().optional(),
  minRent: z.coerce.number().optional(),
  maxRent: z.coerce.number().optional(),
  type: z.string().optional(),
  city: z.string().optional(),
  availability: z.string().optional(),
  sort: z.string().optional(),
});

export const Route = createFileRoute("/browse")({
  validateSearch: searchSchema,
  loaderDeps: ({ search }) => search,
  loader: ({ context, deps }) => context.queryClient.ensureQueryData(propertyListQuery(deps)),
  head: () => ({
    meta: [
      { title: "Browse student homes — NESTLY" },
      {
        name: "description",
        content: "Search real student accommodation by university, city, budget and availability.",
      },
      { property: "og:title", content: "Browse student homes — NESTLY" },
      {
        property: "og:description",
        content: "Search real student accommodation by university, city, budget and availability.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: BrowsePage,
});

function BrowsePage() {
  const search = Route.useSearch();
  const { data: properties } = useSuspenseQuery(propertyListQuery(search));
  const navigate = Route.useNavigate();
  const [query, setQuery] = useState(search.q ?? "");
  const [minimumBudget, setMinimumBudget] = useState(search.minRent?.toString() ?? "");
  const [maximumBudget, setMaximumBudget] = useState(search.maxRent?.toString() ?? "");
  const [budgetError, setBudgetError] = useState("");

  const updateFilter = (key: "type" | "city" | "availability" | "sort", value: string) => {
    void navigate({
      to: ".",
      search: (prev) => ({
        ...prev,
        [key]: value === "all" || (value === "newest" && key !== "sort") ? undefined : value,
      }),
    });
  };

  const submitSearch = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const minRent = minimumBudget ? Number(minimumBudget) : undefined;
    const maxRent = maximumBudget ? Number(maximumBudget) : undefined;
    if (
      (minRent !== undefined && !Number.isFinite(minRent)) ||
      (maxRent !== undefined && !Number.isFinite(maxRent)) ||
      (minRent !== undefined && minRent <= 0) ||
      (maxRent !== undefined && maxRent <= 0)
    ) {
      setBudgetError("Enter a valid rent range.");
      return;
    }
    if (minRent !== undefined && maxRent !== undefined && minRent > maxRent) {
      setBudgetError("Minimum rent must not exceed maximum rent.");
      return;
    }
    setBudgetError("");
    void navigate({
      to: ".",
      search: (prev) => ({
        ...prev,
        q: query.trim() || undefined,
        minRent: minRent || undefined,
        maxRent: maxRent || undefined,
      }),
    });
  };

  const clearFilters = () => {
    setQuery("");
    setMinimumBudget("");
    setMaximumBudget("");
    setBudgetError("");
    void navigate({ to: ".", search: {} });
  };

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <main>
        <section className="bg-hero">
          <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8 lg:px-10">
            <p className="font-accent text-5xl text-primary">find your fit</p>
            <h1 className="mt-2 max-w-3xl text-5xl font-extrabold tracking-[-0.06em] sm:text-6xl">
              A clearer way to find your next home.
            </h1>
            <p className="mt-4 max-w-xl text-sm leading-7 text-muted-foreground">
              Search by the place you study, the budget you have and the kind of space you need.
            </p>
          </div>
        </section>
        <section className="mx-auto max-w-7xl px-5 py-8 sm:px-8 lg:px-10">
          <div className="rounded-3xl border border-border bg-card p-4 sm:p-5">
            <form
              onSubmit={submitSearch}
              className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[1.4fr_0.7fr_0.7fr_0.7fr_auto] lg:items-end"
            >
              <div>
                <Label htmlFor="browse-search">University or city</Label>
                <div className="mt-2 flex items-center gap-2 rounded-2xl border border-input bg-surface px-3">
                  <Search className="size-4 text-primary" />
                  <Input
                    id="browse-search"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Try Nairobi or Moi University"
                    className="h-11 border-0 bg-transparent px-0 shadow-none focus-visible:ring-0"
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="min-rent">Minimum monthly rent (KSh)</Label>
                <Input
                  id="min-rent"
                  type="number"
                  min="0"
                  step="1"
                  value={minimumBudget}
                  onChange={(event) => setMinimumBudget(event.target.value)}
                  placeholder="No minimum"
                  className="mt-2 h-11 rounded-2xl bg-surface"
                />
              </div>
              <div>
                <Label htmlFor="max-rent">Maximum monthly rent (KSh)</Label>
                <Input
                  id="max-rent"
                  type="number"
                  min="0"
                  step="1"
                  value={maximumBudget}
                  onChange={(event) => setMaximumBudget(event.target.value)}
                  placeholder="No maximum"
                  className="mt-2 h-11 rounded-2xl bg-surface"
                />
              </div>
              <Button type="submit" className="h-11 rounded-2xl">
                <Search /> Apply search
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
                value={search.type ?? "all"}
                onChange={(value) => updateFilter("type", value)}
                options={["Studio", "Bedsitter", "One-bedroom", "Private room", "Shared room"]}
              />
              <FilterSelect
                label="Location"
                value={search.city ?? "all"}
                onChange={(value) => updateFilter("city", value)}
                options={["Nairobi", "Eldoret", "Kisumu", "Mombasa", "Thika"]}
              />
              <FilterSelect
                label="Availability"
                value={search.availability ?? "all"}
                onChange={(value) => updateFilter("availability", value)}
                options={["available", "limited"]}
              />
              <div>
                <Label>Sort by</Label>
                <Select
                  value={search.sort ?? "newest"}
                  onValueChange={(value) => updateFilter("sort", value)}
                >
                  <SelectTrigger className="mt-2 h-11 rounded-2xl bg-surface">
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
                <RotateCcw /> Clear filters
              </Button>
            </div>
          </div>
          <div className="mt-8 flex items-center justify-between gap-4">
            <p className="text-sm text-muted-foreground">
              <span className="font-extrabold text-foreground">{properties.length}</span>{" "}
              {properties.length === 1 ? "home" : "homes"} found
            </p>
            <div className="hidden items-center gap-2 text-xs text-muted-foreground sm:flex">
              <SlidersHorizontal className="size-4 text-primary" /> Recently added first
            </div>
          </div>
          {properties.length ? (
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
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}

function FilterSelect({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: string[];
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
