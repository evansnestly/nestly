import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Heart, History, MessageCircle } from "lucide-react";

import { useAuth } from "@/lib/auth-context";
import { useStudentDashboard } from "@/hooks/use-student-dashboard";
import { DashboardSection, DashboardShell } from "@/components/dashboard/dashboard-shell";
import { DashboardError, DashboardLoading } from "@/components/dashboard/dashboard-loading";
import { PropertyCard } from "@/components/properties/property-card";
import { EmptyProperties } from "@/components/properties/empty-properties";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/dashboard")({
  head: () => ({ meta: [{ title: "Your student dashboard — Nestly" }, { name: "description", content: "Your saved homes, recent views and private enquiries on Nestly." }, { property: "og:title", content: "Your student dashboard — Nestly" }, { property: "og:description", content: "Your saved homes, recent views and private enquiries on Nestly." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: DashboardPage,
});

function DashboardPage() {
  return <DashboardShell title="Your Nestly space" description="A calm place to keep your search, your questions and your next move."><DashboardContent /></DashboardShell>;
}

function DashboardContent() {
  const { user } = useAuth();
  const { data, isLoading, error } = useStudentDashboard();
  if (isLoading) return <DashboardLoading />;
  if (error || !data) return <DashboardError />;
  const name = data.profile?.full_name.split(" ")[0] || user?.email?.split("@")[0] || "there";

  return <div className="grid gap-6"><div className="rounded-3xl bg-hero p-6 sm:p-8"><p className="font-accent text-4xl text-primary">welcome back</p><h2 className="mt-2 text-3xl font-extrabold tracking-tight">Hi, {name}.</h2><p className="mt-2 max-w-xl text-sm leading-6 text-muted-foreground">Keep exploring, compare your favourites and ask questions only when you are ready.</p></div><div className="grid gap-4 sm:grid-cols-3"><Stat icon={<Heart />} label="Saved homes" value={data.savedProperties.length} to="/saved" /><Stat icon={<History />} label="Recently viewed" value={data.recentlyViewed.length} to="/dashboard" /><Stat icon={<MessageCircle />} label="Enquiries" value={data.enquiries.length} to="/enquiries" /></div><DashboardSection title="Recommended for you" action={<Button asChild variant="ghost" size="sm" className="rounded-full"><Link to="/browse">See all <ArrowRight /></Link></Button>}><div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">{data.recommended.map((property) => <PropertyCard key={property.id} property={property} />)}</div></DashboardSection><div className="grid gap-6 lg:grid-cols-2"><DashboardSection title="Recently viewed" action={<History className="size-5 text-primary" />}>{data.recentlyViewed.length ? <div className="grid gap-3">{data.recentlyViewed.slice(0, 4).map((property) => <Link key={property.id} to="/properties/$slug" params={{ slug: property.slug }} className="flex items-center justify-between gap-3 rounded-2xl bg-secondary p-4 hover:bg-accent"><div className="min-w-0"><p className="truncate font-bold">{property.title}</p><p className="mt-1 text-xs text-muted-foreground">{property.city} · {property.accommodation_type}</p></div><ArrowRight className="size-4 shrink-0 text-primary" /></Link>)}</div> : <p className="text-sm leading-6 text-muted-foreground">Homes you open will appear here for easy return visits.</p>}</DashboardSection><DashboardSection title="Your shortlist" action={<Link to="/saved" className="text-xs font-bold text-primary">View all</Link>}>{data.savedProperties.length ? <div className="grid gap-3">{data.savedProperties.slice(0, 4).map((property) => <Link key={property.id} to="/properties/$slug" params={{ slug: property.slug }} className="flex items-center justify-between gap-3 rounded-2xl bg-secondary p-4 hover:bg-accent"><div className="min-w-0"><p className="truncate font-bold">{property.title}</p><p className="mt-1 text-xs text-muted-foreground">{property.city} · KSh {property.monthly_rent_kes.toLocaleString()}</p></div><Heart className="size-4 shrink-0 fill-primary text-primary" /></Link>)}</div> : <div><p className="text-sm leading-6 text-muted-foreground">Tap the heart on any home to build your private shortlist.</p><Button asChild variant="outline" className="mt-4 rounded-full"><Link to="/browse">Find a home</Link></Button></div>}</DashboardSection></div></div>;
}

function Stat({ icon, label, value, to }: { icon: React.ReactNode; label: string; value: number; to: string }) {
  return <Link to={to} className="rounded-3xl border border-border bg-card p-5 transition-colors hover:bg-secondary"><div className="flex items-center justify-between"><span className="grid size-10 place-items-center rounded-2xl bg-primary/15 text-primary [&_svg]:size-5">{icon}</span><span className="text-3xl font-extrabold">{value}</span></div><p className="mt-4 text-sm font-bold text-muted-foreground">{label}</p></Link>;
}
