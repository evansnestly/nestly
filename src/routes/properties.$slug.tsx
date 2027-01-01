import { useEffect } from "react";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  ArrowLeft,
  Bath,
  BedDouble,
  CalendarDays,
  Check,
  Heart,
  MapPin,
  MessageCircle,
  Phone,
  ShieldCheck,
} from "lucide-react";

import { propertyDetailQuery } from "@/lib/property-queries";
import { recordPropertyView } from "@/lib/student.functions";
import { useAuth } from "@/lib/auth-context";
import { useSavedProperties } from "@/hooks/use-saved-properties";
import { formatDate, formatKes } from "@/lib/format";
import { whatsappLink } from "@/lib/management-rules";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { PropertyArt } from "@/components/properties/property-card";
import { EnquiryDialog, ReportDialog } from "@/components/properties/property-actions";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/properties/$slug")({
  loader: async ({ context, params }) => {
    const property = await context.queryClient.ensureQueryData(propertyDetailQuery(params.slug));
    if (!property) throw notFound();
    return property;
  },
  head: ({ loaderData }) => ({
    meta: [
      { title: `${loaderData?.title ?? "Tenant home"} — NESTLY` },
      {
        name: "description",
        content: loaderData?.description ?? "View tenant accommodation details on NESTLY.",
      },
      { property: "og:title", content: `${loaderData?.title ?? "Tenant home"} — NESTLY` },
      {
        property: "og:description",
        content: loaderData?.description ?? "View tenant accommodation details on NESTLY.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: PropertyDetailsPage,
  notFoundComponent: PropertyNotFound,
});

function PropertyDetailsPage() {
  const { slug } = Route.useParams();
  const { data: property } = useSuspenseQuery(propertyDetailQuery(slug));
  const { user } = useAuth();
  const { savedIds, toggleProperty, pending } = useSavedProperties();
  const recordView = useServerFn(recordPropertyView);
  const queryClient = useQueryClient();
  const viewMutation = useMutation({
    mutationFn: (propertyId: string) => recordView({ data: { propertyId } }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["student-dashboard"] });
    },
  });
  const mutateView = viewMutation.mutate;

  useEffect(() => {
    if (user && property) mutateView(property.id);
  }, [user, property, mutateView]);

  if (!property) return <PropertyNotFound />;
  const saved = savedIds.includes(property.id);

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <main className="mx-auto max-w-7xl px-5 py-8 sm:px-8 lg:px-10">
        <Link
          to="/browse"
          className="inline-flex items-center gap-2 text-sm font-bold text-muted-foreground hover:text-primary"
        >
          <ArrowLeft className="size-4" /> Back to browse
        </Link>
        <div className="mt-6 grid gap-8 lg:grid-cols-[1.2fr_0.8fr]">
          <div>
            <PropertyArt property={property} large />
            <div className="mt-4 grid grid-cols-2 gap-4">
              <div className="rounded-3xl border border-border bg-card p-5">
                <BedDouble className="size-6 text-primary" />
                <p className="mt-3 text-sm font-bold">Study-friendly space</p>
                <p className="mt-1 text-xs leading-5 text-muted-foreground">
                  Useful details for your daily routine.
                </p>
              </div>
              <div className="rounded-3xl border border-border bg-card p-5">
                <ShieldCheck className="size-6 text-primary" />
                <p className="mt-3 text-sm font-bold">Private by default</p>
                <p className="mt-1 text-xs leading-5 text-muted-foreground">
                  Your contact details stay under your control.
                </p>
              </div>
            </div>
          </div>
          <aside className="h-fit rounded-3xl border border-border bg-card p-6 lg:sticky lg:top-6">
            <div className="flex items-center justify-between gap-3">
              <span
                className={`rounded-full px-3 py-1 text-xs font-extrabold uppercase tracking-[0.14em] ${property.availability === "available" ? "bg-success text-success-foreground" : "bg-warning text-warning-foreground"}`}
              >
                {property.availability}
              </span>
              <Button
                variant="outline"
                size="icon"
                className="rounded-full"
                onClick={() => toggleProperty(property.id)}
                disabled={pending}
                aria-label={saved ? "Remove from saved homes" : "Save this home"}
              >
                <Heart className={saved ? "fill-primary text-primary" : ""} />
              </Button>
            </div>
            <p className="mt-6 text-xs font-extrabold uppercase tracking-[0.18em] text-primary">
              {property.accommodation_type}
            </p>
            <h1 className="mt-2 text-4xl font-extrabold tracking-[-0.06em]">{property.title}</h1>
            <p className="mt-3 flex items-center gap-2 text-sm text-muted-foreground">
              <MapPin className="size-4 text-primary" />
              {property.neighborhood}, {property.city}
            </p>
            <div className="mt-6 border-y border-border py-5">
              <span className="text-3xl font-extrabold">
                {formatKes(property.monthly_rent_kes)}
              </span>
              <span className="text-sm text-muted-foreground"> / month</span>
            </div>
            <div className="grid grid-cols-3 gap-3 py-5 text-center text-sm">
              <div>
                <BedDouble className="mx-auto size-5 text-primary" />
                <p className="mt-2 font-bold">{property.bedrooms} bed</p>
              </div>
              <div>
                <Bath className="mx-auto size-5 text-primary" />
                <p className="mt-2 font-bold">{property.bathrooms} bath</p>
              </div>
              <div>
                <CalendarDays className="mx-auto size-5 text-primary" />
                <p className="mt-2 text-xs font-bold leading-5">
                  {formatDate(property.available_from)}
                </p>
              </div>
            </div>
            <EnquiryDialog property={property} />
            {(property.landlord_contact?.contact_phone ||
              property.landlord_contact?.whatsapp_number) && (
              <div className="mt-4 rounded-2xl border border-border p-4">
                <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-muted-foreground">
                  Contact the landlord
                </p>
                <div className="mt-3 grid gap-2">
                  {property.landlord_contact.contact_phone && (
                    <Button asChild variant="outline" className="w-full rounded-full">
                      <a href={`tel:${property.landlord_contact.contact_phone}`}>
                        <Phone /> Call {property.landlord_contact.contact_phone}
                      </a>
                    </Button>
                  )}
                  {property.landlord_contact.whatsapp_number && (
                    <Button asChild variant="outline" className="w-full rounded-full">
                      <a
                        href={whatsappLink(property.landlord_contact.whatsapp_number)}
                        target="_blank"
                        rel="noreferrer"
                      >
                        <MessageCircle /> WhatsApp {property.landlord_contact.whatsapp_number}
                      </a>
                    </Button>
                  )}
                </div>
              </div>
            )}
            <ReportDialog property={property} />
            <p className="mt-4 text-center text-xs leading-5 text-muted-foreground">
              No rental deposits are collected on NESTLY.
            </p>
          </aside>
        </div>
        <section className="mt-12 grid gap-8 lg:grid-cols-[1.2fr_0.8fr]">
          <div className="rounded-3xl border border-border bg-card p-6 sm:p-8">
            <h2 className="text-2xl font-extrabold tracking-tight">About this home</h2>
            <p className="mt-4 text-sm leading-7 text-muted-foreground">{property.description}</p>
            <h3 className="mt-8 text-lg font-extrabold">Amenities</h3>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {property.amenities.map((amenity) => (
                <div
                  key={amenity}
                  className="flex items-center gap-2 text-sm text-muted-foreground"
                >
                  <Check className="size-4 text-primary" />
                  {amenity}
                </div>
              ))}
            </div>
          </div>
          <div className="rounded-3xl border border-border bg-card p-6 sm:p-8">
            <h2 className="text-2xl font-extrabold tracking-tight">Location & study</h2>
            <div className="mt-5 grid gap-4 text-sm">
              <div className="rounded-2xl bg-secondary p-4">
                <p className="text-xs uppercase tracking-[0.16em] text-muted-foreground">
                  Nearest institution
                </p>
                <p className="mt-2 font-bold">{property.university ?? "Ask the property team"}</p>
              </div>
              <div className="rounded-2xl bg-secondary p-4">
                <p className="text-xs uppercase tracking-[0.16em] text-muted-foreground">
                  Distance
                </p>
                <p className="mt-2 font-bold">
                  {property.distance_km ? `${property.distance_km} km` : "Not provided"}
                </p>
              </div>
              <div className="rounded-2xl border border-dashed border-input p-4 text-sm leading-6 text-muted-foreground">
                <MapPin className="mb-2 size-5 text-primary" />
                Map integration will appear here when a map provider is configured.
              </div>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}

function PropertyNotFound() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-5 text-center">
      <div>
        <h1 className="text-3xl font-extrabold">This home is no longer listed.</h1>
        <p className="mt-3 text-muted-foreground">Explore other real homes on NESTLY.</p>
        <Button asChild className="mt-6 rounded-full">
          <Link to="/browse">Browse homes</Link>
        </Button>
      </div>
    </div>
  );
}
