import { Link } from "@tanstack/react-router";
import { ArrowUpRight, Building2, Heart, MapPin } from "lucide-react";

import type { Property } from "@/lib/types";
import { formatKes } from "@/lib/format";
import { useSavedProperties } from "@/hooks/use-saved-properties";
import { Button } from "@/components/ui/button";

export function PropertyArt({ property, large = false }: { property: Property; large?: boolean }) {
  const image = property.property_images?.slice().sort((a, b) => a.sort_order - b.sort_order)[0];
  if (image?.image_url) {
    return (
      <div
        className={`relative overflow-hidden bg-property-art ${large ? "min-h-[360px] rounded-3xl" : "aspect-[4/3] rounded-t-3xl"}`}
      >
        <img
          src={image.image_url}
          alt={image.alt_text || property.title}
          width={1200}
          height={900}
          {...(large ? { fetchPriority: "high" as const } : { loading: "lazy" as const })}
          className="absolute inset-0 size-full object-cover"
        />
      </div>
    );
  }
  return (
    <div
      className={`relative overflow-hidden bg-property-art ${large ? "min-h-[360px] rounded-3xl" : "aspect-[4/3] rounded-t-3xl"}`}
    >
      <div className="absolute -right-10 -top-16 size-52 rounded-full border border-primary-foreground/10" />
      <div className="absolute -right-2 -top-8 size-36 rounded-full border border-primary-foreground/10" />
      <div className="absolute bottom-0 left-0 h-2/3 w-full bg-aurora opacity-70" />
      <div className="relative flex h-full min-h-[inherit] flex-col justify-between p-6">
        <div className="flex items-center justify-between">
          <span className="rounded-full border border-primary-foreground/20 px-3 py-1 text-[0.65rem] font-extrabold uppercase tracking-[0.18em] text-primary-foreground/80">
            NESTLY living
          </span>
          <Building2 className="size-8 text-primary-foreground/70" strokeWidth={1.4} />
        </div>
        <div>
          <p className="font-accent text-4xl leading-none text-primary-foreground/90">
            a place to begin
          </p>
          <p className="mt-3 text-xs font-bold uppercase tracking-[0.2em] text-primary-foreground/60">
            No property photo provided
          </p>
        </div>
      </div>
    </div>
  );
}

export function PropertyCard({ property }: { property: Property }) {
  const { savedIds, toggleProperty, pending } = useSavedProperties();
  const saved = savedIds.includes(property.id);

  return (
    <article className="group overflow-hidden rounded-3xl border border-border bg-card shadow-2xl shadow-background/20 transition-transform duration-300 hover:-translate-y-1">
      <div className="relative">
        <Link
          to="/properties/$slug"
          params={{ slug: property.slug }}
          aria-label={`View ${property.title}`}
        >
          <PropertyArt property={property} />
        </Link>
        <div className="absolute left-4 top-4 flex flex-wrap gap-2">
          <span
            className={`rounded-full px-3 py-1 text-[0.65rem] font-extrabold uppercase tracking-[0.12em] ${property.availability === "available" ? "bg-success text-success-foreground" : "bg-warning text-warning-foreground"}`}
          >
            {property.availability === "available" ? "Available" : "Limited"}
          </span>
        </div>
        <Button
          variant="secondary"
          size="icon"
          className="absolute right-4 top-4 rounded-full bg-background/75 text-foreground backdrop-blur-md hover:bg-background"
          onClick={() => toggleProperty(property.id)}
          disabled={pending}
          aria-label={
            saved ? `Remove ${property.title} from saved homes` : `Save ${property.title}`
          }
        >
          <Heart className={saved ? "fill-primary text-primary" : ""} />
        </Button>
      </div>
      <div className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">
              {property.accommodation_type}
            </p>
            <h3 className="mt-2 truncate text-lg font-extrabold tracking-tight text-foreground">
              {property.title}
            </h3>
          </div>
        </div>
        <div className="mt-3 flex items-center gap-1.5 text-sm text-muted-foreground">
          <MapPin className="size-4 text-primary" />
          {property.neighborhood}, {property.city}
        </div>
        <div className="mt-5 flex items-end justify-between gap-3 border-t border-border pt-4">
          <div>
            <span className="text-xl font-extrabold text-foreground">
              {formatKes(property.monthly_rent_kes)}
            </span>
            <span className="text-xs text-muted-foreground"> / month</span>
          </div>
          <Button asChild size="sm" variant="outline" className="rounded-full">
            <Link to="/properties/$slug" params={{ slug: property.slug }}>
              Details <ArrowUpRight />
            </Link>
          </Button>
        </div>
      </div>
    </article>
  );
}
