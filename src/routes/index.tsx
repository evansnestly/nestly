import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowDown, ArrowRight, Check, MapPin, Search, ShieldCheck, Sparkles } from "lucide-react";

import { propertyListQuery } from "@/lib/property-queries";
import { formatKes } from "@/lib/format";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { PropertyCard } from "@/components/properties/property-card";
import { EmptyProperties } from "@/components/properties/empty-properties";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const homeQuery = { limit: 3, sort: "newest" };

export const Route = createFileRoute("/")({
  loader: ({ context }) => context.queryClient.ensureQueryData(propertyListQuery(homeQuery)),
  head: () => ({
    meta: [
      { title: "NESTLY — Find your next student home" },
      {
        name: "description",
        content: "Student housing and university rentals made simple across Kenya.",
      },
      { property: "og:title", content: "NESTLY — Find your next student home" },
      {
        property: "og:description",
        content: "Student housing and university rentals made simple across Kenya.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: HomePage,
});

function HomePage() {
  const { data: properties } = useSuspenseQuery(propertyListQuery(homeQuery));
  const navigate = Route.useNavigate();
  const [query, setQuery] = useState("");
  const featured = properties[0];

  const submitSearch = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void navigate({ to: "/browse", search: query.trim() ? { q: query.trim() } : {} });
  };

  return (
    <div className="bg-background">
      <section className="relative overflow-hidden bg-hero">
        <div className="absolute inset-0 bg-aurora" />
        <div className="absolute -left-40 top-1/3 size-96 rounded-full bg-violet/20 blur-3xl" />
        <SiteHeader overlay />
        <div className="relative mx-auto flex min-h-[100svh] max-w-7xl flex-col justify-center px-5 pb-16 pt-32 sm:px-8 lg:px-10">
          <div className="max-w-3xl">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-primary-foreground/15 bg-primary-foreground/5 px-4 py-2 text-xs font-bold uppercase tracking-[0.18em] text-primary-foreground/80">
              <Sparkles className="size-4 text-primary" /> Student living, reimagined
            </div>
            <h1 className="text-6xl font-extrabold leading-[0.93] tracking-[-0.075em] text-foreground sm:text-7xl lg:text-[7.5rem]">
              Find a place you'll love
              <span className="mt-1 block font-accent text-7xl leading-[0.9] tracking-normal text-primary sm:text-8xl lg:text-[8.5rem]">
                calling home.
              </span>
            </h1>
            <p className="mt-7 max-w-xl text-base leading-7 text-muted-foreground sm:text-lg">
              NESTLY helps students discover accommodation across Kenya. Explore locations, compare
              prices and find a space that fits your student life.
            </p>
            <form
              onSubmit={submitSearch}
              className="glass-panel mt-9 flex flex-col gap-2 rounded-3xl p-2 sm:flex-row sm:items-center sm:rounded-full"
              role="search"
            >
              <div className="flex min-w-0 flex-1 items-center gap-3 px-4">
                <Search className="size-5 shrink-0 text-primary" />
                <Input
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  type="search"
                  maxLength={120}
                  placeholder="Search by university or city..."
                  aria-label="Search by university or city"
                  className="h-12 border-0 bg-transparent px-0 text-base shadow-none focus-visible:ring-0"
                />
              </div>
              <Button type="submit" size="lg" className="h-12 rounded-2xl px-7 sm:rounded-full">
                <Search /> Search homes
              </Button>
            </form>
            <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <Check className="size-3.5 text-primary" /> No hidden deposits
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Check className="size-3.5 text-primary" /> Privacy-first enquiries
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Check className="size-3.5 text-primary" /> Built for Kenyan students
              </span>
            </div>
          </div>
          <div className="mt-14 grid items-end gap-8 lg:grid-cols-[1fr_auto]">
            {featured ? (
              <Link
                to="/properties/$slug"
                params={{ slug: featured.slug }}
                className="glass-panel group flex max-w-xl items-center gap-4 rounded-3xl p-4 transition-colors hover:bg-card/80"
              >
                <div className="grid size-14 shrink-0 place-items-center rounded-2xl bg-primary text-primary-foreground">
                  <MapPin className="size-6" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[0.65rem] font-extrabold uppercase tracking-[0.18em] text-primary">
                    Featured home
                  </p>
                  <p className="mt-1 truncate font-extrabold text-foreground">{featured.title}</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {featured.neighborhood}, {featured.city} ·{" "}
                    {formatKes(featured.monthly_rent_kes)} / month
                  </p>
                </div>
                <ArrowRight className="size-5 shrink-0 text-primary transition-transform group-hover:translate-x-1" />
              </Link>
            ) : (
              <div />
            )}
            <div className="flex max-w-md flex-wrap gap-3 text-xs font-bold text-muted-foreground">
              <span className="rounded-full border border-border px-4 py-2">
                Real database listings
              </span>
              <span className="rounded-full border border-border px-4 py-2">
                Private student accounts
              </span>
              <span className="rounded-full border border-border px-4 py-2">Built for Kenya</span>
            </div>
          </div>
          <a
            href="#featured"
            className="mt-12 inline-flex w-fit items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-muted-foreground hover:text-primary"
          >
            <ArrowDown className="size-4 animate-bounce text-primary" /> Scroll to explore
          </a>
        </div>
      </section>

      <section id="featured" className="mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:px-10">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-primary">
              A softer landing
            </p>
            <h2 className="mt-3 text-4xl font-extrabold tracking-[-0.05em] sm:text-5xl">
              Homes that fit student life.
            </h2>
          </div>
          <Button asChild variant="outline" className="w-fit rounded-full">
            <Link to="/browse">
              Browse all homes <ArrowRight />
            </Link>
          </Button>
        </div>
        {properties.length ? (
          <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {properties.map((property) => (
              <PropertyCard key={property.id} property={property} />
            ))}
          </div>
        ) : (
          <div className="mt-8">
            <EmptyProperties
              title="No accommodation available yet. Check back soon."
              description=""
            />
          </div>
        )}
      </section>

      <section className="border-y border-border bg-violet-deep/25">
        <div className="mx-auto grid max-w-7xl gap-10 px-5 py-20 sm:px-8 lg:grid-cols-[0.9fr_1.1fr] lg:px-10">
          <div>
            <p className="font-accent text-5xl text-primary">less searching</p>
            <h2 className="mt-2 text-4xl font-extrabold leading-tight tracking-[-0.05em]">
              More living, learning and becoming.
            </h2>
            <p className="mt-5 max-w-md text-sm leading-7 text-muted-foreground">
              NESTLY keeps the search clear: realistic prices, useful details and a private way to
              ask questions before you make a move.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Feature
              icon={<ShieldCheck />}
              title="Privacy comes first"
              text="Your name, email and phone are never public. You choose what to share in every enquiry."
            />
            <Feature
              icon={<Search />}
              title="Search with clarity"
              text="Filter by budget, city, accommodation type and availability without the noise."
            />
            <Feature
              icon={<Sparkles />}
              title="Save your maybes"
              text="Keep a personal shortlist and pick up your search whenever you are ready."
            />
            <Feature
              icon={<Check />}
              title="No rental deposits"
              text="NESTLY does not collect rental deposits in this phase. Take your time and ask questions."
            />
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:px-10">
        <h2 className="text-4xl font-extrabold tracking-[-0.05em]">How NESTLY Works</h2>
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          <Feature icon={<Search />} title="Discover" text="Explore available student accommodation." />
          <Feature icon={<MapPin />} title="Compare" text="Compare prices, locations and amenities." />
          <Feature icon={<Check />} title="Find Your Home" text="Connect with property owners." />
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-20 text-center sm:px-8 lg:px-10">
        <p className="font-accent text-5xl text-primary">ready when you are</p>
        <h2 className="mx-auto mt-2 max-w-2xl text-4xl font-extrabold tracking-[-0.05em]">
          Your next home is a few good questions away.
        </h2>
        <Button asChild size="lg" className="mt-8 rounded-full px-8">
          <Link to="/browse">
            Find your home <ArrowRight />
          </Link>
        </Button>
      </section>
      <SiteFooter />
    </div>
  );
}

function Feature({ icon, title, text }: { icon: React.ReactNode; title: string; text: string }) {
  return (
    <div className="rounded-3xl border border-border bg-card/60 p-5">
      <div className="grid size-10 place-items-center rounded-2xl bg-primary/15 text-primary [&_svg]:size-5">
        {icon}
      </div>
      <h3 className="mt-4 font-extrabold">{title}</h3>
      <p className="mt-2 text-sm leading-6 text-muted-foreground">{text}</p>
    </div>
  );
}
