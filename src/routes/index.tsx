import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  Banknote,
  Building2,
  Check,
  HeartHandshake,
  MapPin,
  MessageCircle,
  Search,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";

import { useAuth } from "@/lib/auth-context";
import { getMyRoles } from "@/lib/management.functions";
import { dashboardForAccount } from "@/lib/management-rules";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const accommodationTypes = [
  "Bedsitter",
  "Single room",
  "Shared room",
  "Apartment",
  "Hostel",
  "Studio",
  "One-bedroom",
  "Private room",
];

export const Route = createFileRoute("/")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "NESTLY — Find your space. Find your home." },
      {
        name: "description",
        content:
          "Discover rental accommodation that suits your lifestyle, location and budget across Kenya.",
      },
      { property: "og:title", content: "NESTLY — Find your space. Find your home." },
      {
        property: "og:description",
        content: "Find rental accommodation that fits your lifestyle, location and budget.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: HomePage,
});

function HomePage() {
  const { loading, user } = useAuth();
  const navigate = Route.useNavigate();
  const [location, setLocation] = useState("");
  const [type, setType] = useState("");
  const [minimumRent, setMinimumRent] = useState("");
  const [maximumRent, setMaximumRent] = useState("");
  const [searchError, setSearchError] = useState("");
  useEffect(() => {
    if (loading || !user) return;
    let active = true;
    void getMyRoles()
      .then((roles) => {
        if (active)
          void navigate({
            to: dashboardForAccount(roles, user.user_metadata.account_type),
            replace: true,
          });
      })
      .catch((error: unknown) => {
        if (active)
          toast.error(
            error instanceof Error ? error.message : "Your account type could not be verified.",
          );
      });
    return () => {
      active = false;
    };
  }, [loading, navigate, user]);

  const submitSearch = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const minRent = minimumRent ? Number(minimumRent) : undefined;
    const maxRent = maximumRent ? Number(maximumRent) : undefined;
    if (
      (minRent !== undefined && (!Number.isFinite(minRent) || minRent <= 0)) ||
      (maxRent !== undefined && (!Number.isFinite(maxRent) || maxRent <= 0))
    ) {
      setSearchError("Enter a valid rent range.");
      return;
    }
    if (minRent !== undefined && maxRent !== undefined && minRent > maxRent) {
      setSearchError("Minimum rent must not exceed maximum rent.");
      return;
    }
    setSearchError("");
    void navigate({
      to: "/browse",
      search: {
        q: location.trim() || undefined,
        type: type || undefined,
        minRent: minRent || undefined,
        maxRent: maxRent || undefined,
      },
    });
  };

  return (
    <div className="bg-background">
      <section className="relative overflow-hidden bg-hero">
        <div className="absolute inset-0 bg-aurora" />
        <div className="absolute -left-40 top-1/3 size-96 rounded-full bg-violet/20 blur-3xl" />
        <div className="absolute -right-36 top-24 size-96 rounded-full bg-primary/10 blur-3xl" />
        <SiteHeader overlay />
        <main className="relative mx-auto grid min-h-[100svh] max-w-7xl items-center gap-12 px-5 pb-16 pt-28 sm:px-8 lg:grid-cols-[1.05fr_0.95fr] lg:px-10 lg:pt-24">
          <div className="py-8 lg:py-12">
            <p className="inline-flex items-center gap-2 rounded-full border border-primary-foreground/15 bg-primary-foreground/5 px-4 py-2 text-xs font-bold uppercase tracking-[0.18em] text-primary-foreground/80">
              <Sparkles className="size-4 text-primary" />
              Rental accommodation, made clearer
            </p>
            <p className="mt-7 text-sm font-bold tracking-wide text-primary sm:text-base">
              Find your space. Find your home.
            </p>
            <h1 className="mt-3 max-w-3xl text-5xl font-extrabold leading-[0.98] tracking-[-0.065em] text-foreground sm:text-6xl lg:text-7xl">
              Find a place you&apos;ll love calling home.
            </h1>
            <p className="mt-6 max-w-xl text-base leading-7 text-muted-foreground sm:text-lg">
              Discover rental accommodation that suits your lifestyle, location and budget. Your
              next home is just a search away.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Button asChild size="lg" className="rounded-full px-7">
                <Link to="/accommodation">
                  Explore Accommodation <ArrowRight />
                </Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="rounded-full border-primary/40 bg-background/40 px-7"
              >
                <Link to="/account">Create Account / Login</Link>
              </Button>
            </div>

            <form
              onSubmit={submitSearch}
              className="glass-panel mt-8 rounded-3xl p-4 sm:p-5"
              role="search"
              aria-label="Search rental accommodation"
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="home-location" className="text-xs font-bold text-foreground">
                    Location
                  </label>
                  <div className="mt-2 flex h-11 items-center gap-2 rounded-2xl border border-input bg-background/70 px-3">
                    <MapPin className="size-4 shrink-0 text-primary" />
                    <Input
                      id="home-location"
                      value={location}
                      onChange={(event) => setLocation(event.target.value)}
                      type="search"
                      maxLength={120}
                      placeholder="City, estate or university"
                      className="h-full border-0 bg-transparent px-0 shadow-none focus-visible:ring-0"
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="home-type" className="text-xs font-bold text-foreground">
                    Accommodation type
                  </label>
                  <Select
                    value={type || "any"}
                    onValueChange={(value) => setType(value === "any" ? "" : value)}
                  >
                    <SelectTrigger
                      id="home-type"
                      className="mt-2 h-11 rounded-2xl bg-background/70"
                    >
                      <SelectValue placeholder="Any type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="any">Any type</SelectItem>
                      {accommodationTypes.map((option) => (
                        <SelectItem key={option} value={option}>
                          {option}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label htmlFor="home-min-rent" className="text-xs font-bold text-foreground">
                    Minimum price (KSh / month)
                  </label>
                  <div className="mt-2 flex h-11 items-center gap-2 rounded-2xl border border-input bg-background/70 px-3">
                    <Banknote className="size-4 shrink-0 text-primary" />
                    <Input
                      id="home-min-rent"
                      type="number"
                      min="1"
                      step="1"
                      value={minimumRent}
                      onChange={(event) => setMinimumRent(event.target.value)}
                      placeholder="No minimum"
                      className="h-full border-0 bg-transparent px-0 shadow-none focus-visible:ring-0"
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="home-max-rent" className="text-xs font-bold text-foreground">
                    Maximum price (KSh / month)
                  </label>
                  <div className="mt-2 flex h-11 items-center gap-2 rounded-2xl border border-input bg-background/70 px-3">
                    <Banknote className="size-4 shrink-0 text-primary" />
                    <Input
                      id="home-max-rent"
                      type="number"
                      min="1"
                      step="1"
                      value={maximumRent}
                      onChange={(event) => setMaximumRent(event.target.value)}
                      placeholder="No maximum"
                      className="h-full border-0 bg-transparent px-0 shadow-none focus-visible:ring-0"
                    />
                  </div>
                </div>
              </div>
              {searchError && (
                <p role="alert" className="mt-3 text-sm text-destructive">
                  {searchError}
                </p>
              )}
              <Button type="submit" size="lg" className="mt-4 h-12 w-full rounded-2xl sm:w-auto">
                <Search /> Search accommodation
              </Button>
            </form>

            <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <Check className="size-3.5 text-primary" /> Real property listings
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Check className="size-3.5 text-primary" /> Private tenant enquiries
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Check className="size-3.5 text-primary" /> Built for Kenya
              </span>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-xl lg:py-10">
            <div className="absolute -inset-4 rounded-[2.5rem] bg-gradient-to-br from-primary/20 via-transparent to-violet/20 blur-2xl" />
            <div className="relative overflow-hidden rounded-[2rem] border border-white/10 bg-gradient-to-br from-violet-deep via-background to-primary/20 p-7 shadow-2xl shadow-black/30 sm:p-9">
              <div className="absolute -right-10 -top-10 size-52 rounded-full border border-primary/20" />
              <div className="absolute -bottom-16 -left-16 size-64 rounded-full border border-primary/15" />
              <div className="relative">
                <div className="grid size-16 place-items-center rounded-3xl border border-primary/25 bg-primary/10 text-primary">
                  <Building2 className="size-8" />
                </div>
                <p className="mt-6 text-xs font-bold uppercase tracking-[0.2em] text-primary">
                  Better connections start here
                </p>
                <h2 className="mt-3 max-w-sm text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
                  A place for tenants and the people who house them.
                </h2>
                <p className="mt-4 max-w-md text-sm leading-6 text-muted-foreground">
                  Discover genuine accommodation, compare clear details and make thoughtful
                  connections through NESTLY.
                </p>
                <div className="mt-8 grid gap-3 sm:grid-cols-2">
                  <div className="rounded-2xl border border-white/10 bg-background/35 p-4">
                    <p className="text-sm font-extrabold">For tenants</p>
                    <p className="mt-1 text-xs leading-5 text-muted-foreground">
                      Explore options that fit your life and budget.
                    </p>
                  </div>
                  <div className="rounded-2xl border border-white/10 bg-background/35 p-4">
                    <p className="text-sm font-extrabold">For landlords</p>
                    <p className="mt-1 text-xs leading-5 text-muted-foreground">
                      Connect with tenants looking for a home.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </main>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:px-10">
        <div className="grid items-center gap-10 lg:grid-cols-[0.9fr_1.1fr]">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-primary">
              About NESTLY
            </p>
            <h2 className="mt-3 text-4xl font-extrabold tracking-[-0.05em] sm:text-5xl">
              One place to find a better fit.
            </h2>
          </div>
          <p className="max-w-2xl text-base leading-8 text-muted-foreground">
            NESTLY brings tenants searching for accommodation together with landlords who have
            spaces to offer. We make it easier to discover genuine property listings, understand
            rental details and take the next step with confidence.
          </p>
        </div>
        <div className="mt-10 grid gap-5 md:grid-cols-2">
          <Feature
            icon={<Search />}
            title="For tenants"
            text="Discover suitable accommodation by location, type and budget, then compare the details that matter before making an inquiry."
          />
          <Feature
            icon={<Building2 />}
            title="For landlords"
            text="Give your accommodation visibility with tenants looking for housing and connect with them through property inquiries."
          />
        </div>
      </section>

      <section id="how-it-works" className="scroll-mt-8 border-y border-border bg-violet-deep/25">
        <div className="mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:px-10">
          <div className="max-w-2xl">
            <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-primary">
              Simple from the start
            </p>
            <h2 className="mt-3 text-4xl font-extrabold tracking-[-0.05em] sm:text-5xl">
              How NESTLY Works
            </h2>
          </div>
          <div className="mt-9 grid gap-5 md:grid-cols-3">
            <Step
              number="01"
              icon={<Search />}
              title="Explore"
              text="Browse available rental accommodation in the places you want to live."
            />
            <Step
              number="02"
              icon={<Building2 />}
              title="Compare"
              text="Compare prices, locations and facilities to find the right fit."
            />
            <Step
              number="03"
              icon={<HeartHandshake />}
              title="Connect"
              text="Make an enquiry and connect with the landlord about your next home."
            />
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:px-10">
        <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr]">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-primary">
              Why Tenants Choose NESTLY
            </p>
            <h2 className="mt-3 text-4xl font-extrabold leading-tight tracking-[-0.05em] sm:text-5xl">
              Find your next home with confidence.
            </h2>
            <p className="mt-5 max-w-md text-sm leading-7 text-muted-foreground">
              A clearer rental home search, with the information you need to make your next move.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Feature
              icon={<Search />}
              title="Easy discovery"
              text="Search by location, accommodation type and the monthly price that works for you."
            />
            <Feature
              icon={<Banknote />}
              title="Transparent information"
              text="Review property details, rent and facilities before deciding to make an enquiry."
            />
            <Feature
              icon={<ShieldCheck />}
              title="Real property listings"
              text="Explore published accommodation records from the NESTLY marketplace."
            />
            <Feature
              icon={<MessageCircle />}
              title="Convenient enquiries"
              text="Ask landlords about a property through the platform when you are ready."
            />
          </div>
        </div>
      </section>

      <section className="border-y border-border bg-violet-deep/25">
        <div className="mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:px-10">
          <div className="max-w-2xl">
            <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-primary">
              Why Landlords Should Join NESTLY
            </p>
            <h2 className="mt-3 text-4xl font-extrabold tracking-[-0.05em] sm:text-5xl">
              Connect your property with tenants looking for a home.
            </h2>
          </div>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Feature
              icon={<Sparkles />}
              title="Greater visibility"
              text="Help more tenants discover your accommodation through the NESTLY marketplace."
            />
            <Feature
              icon={<Search />}
              title="Reach tenant seekers"
              text="Put your property in front of tenants searching by location and budget."
            />
            <Feature
              icon={<Building2 />}
              title="Listing management"
              text="NESTLY is building tools for landlords to manage their property listings."
            />
            <Feature
              icon={<MessageCircle />}
              title="Tenant enquiries"
              text="Give tenants a platform to ask about your accommodation."
            />
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 pb-20 sm:px-8 lg:px-10">
        <div className="relative overflow-hidden rounded-[2rem] border border-primary/20 bg-gradient-to-br from-violet-deep via-card to-primary/10 px-6 py-12 sm:px-10 sm:py-16">
          <div className="absolute -right-16 -top-20 size-64 rounded-full border border-primary/20" />
          <div className="relative flex flex-col gap-7 md:flex-row md:items-center md:justify-between">
            <div className="max-w-2xl">
              <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-primary">
                For landlords
              </p>
              <h2 className="mt-3 text-3xl font-extrabold tracking-[-0.05em] sm:text-4xl">
                Have a place tenants can call home?
              </h2>
              <p className="mt-3 max-w-xl text-sm leading-7 text-muted-foreground">
                List your accommodation on NESTLY and help tenants find a place that fits.
              </p>
            </div>
            <Button asChild size="lg" className="w-fit shrink-0 rounded-full px-7">
              <ListPropertyButton loggedIn={Boolean(user)} />
            </Button>
          </div>
        </div>
      </section>

      <section className="border-t border-border bg-background">
        <div className="mx-auto max-w-7xl px-5 py-20 text-center sm:px-8 lg:px-10">
          <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-primary">
            Take your next step
          </p>
          <h2 className="mx-auto mt-3 max-w-2xl text-4xl font-extrabold tracking-[-0.05em] sm:text-5xl">
            Find your space. Find your home.
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-sm leading-7 text-muted-foreground">
            Explore accommodation, connect with NESTLY or access your account.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Button asChild className="rounded-full">
              <Link to="/accommodation">
                Explore Accommodation <ArrowRight />
              </Link>
            </Button>
            <Button asChild variant="outline" className="rounded-full">
              <Link to="/inquiry">Send Inquiry</Link>
            </Button>
            <Button asChild variant="outline" className="rounded-full">
              <Link to="/account">Account</Link>
            </Button>
            <Button asChild variant="outline" className="rounded-full">
              <ListPropertyButton loggedIn={Boolean(user)} />
            </Button>
            <Button asChild variant="ghost" className="rounded-full">
              <Link to="/login">Log In</Link>
            </Button>
            <Button asChild variant="ghost" className="rounded-full">
              <Link to="/register">Create Account</Link>
            </Button>
          </div>
        </div>
      </section>

      <SiteFooter brandTagline="Find your space. Find your home." />
    </div>
  );
}

function ListPropertyButton({ loggedIn }: { loggedIn: boolean }) {
  return loggedIn ? (
    <Link to="/landlord/dashboard">
      List Your Property <ArrowRight />
    </Link>
  ) : (
    <Link to="/register" search={{ accountType: "landlord" }}>
      List Your Property <ArrowRight />
    </Link>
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

function Step({
  number,
  icon,
  title,
  text,
}: {
  number: string;
  icon: React.ReactNode;
  title: string;
  text: string;
}) {
  return (
    <article className="rounded-3xl border border-border bg-card/60 p-6">
      <div className="flex items-center justify-between">
        <div className="grid size-11 place-items-center rounded-2xl bg-primary/15 text-primary [&_svg]:size-5">
          {icon}
        </div>
        <span className="text-sm font-extrabold tracking-widest text-primary">{number}</span>
      </div>
      <h3 className="mt-5 text-xl font-extrabold">{title}</h3>
      <p className="mt-2 text-sm leading-6 text-muted-foreground">{text}</p>
    </article>
  );
}
