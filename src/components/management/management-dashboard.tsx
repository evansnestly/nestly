import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import {
  Building2,
  CirclePlus,
  ExternalLink,
  LayoutDashboard,
  MapPin,
  MessageCircle,
  Pencil,
  Settings,
  Trash2,
} from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { supabase } from "@/integrations/supabase/client";
import type { Profile, Property } from "@/lib/types";
import * as actions from "@/lib/management.functions";
import { DashboardSignOutButton, SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { DashboardSection } from "@/components/dashboard/dashboard-shell";
import { useSectionNavigation } from "@/hooks/use-section-navigation";
import { PropertyArt } from "@/components/properties/property-card";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import { formatKes } from "@/lib/format";
import { updateMyProfile } from "@/lib/student.functions";
import { PhoneSection } from "@/routes/_authenticated/settings";

type Mode = "admin" | "landlord";
type MutationAction = {
  kind: "moderate" | "delete" | "enquiry" | "availability";
  id: string;
  status?: string;
};
type State = {
  tab?: string | undefined;
  page?: number | undefined;
  propertiesPage?: number | undefined;
  enquiriesPage?: number | undefined;
  usersPage?: number | undefined;
  status?: string | undefined;
};
type ManagementData = {
  properties: Property[];
  total: number;
  enquiries: {
    id: string;
    message: string;
    status: string;
    created_at: string;
    property: { title: string; owner_id: string } | null;
    contact: { email: string | null; phone: string | null };
  }[];
  enquiryTotal: number;
  plots: { id: string; name: string }[];
  profile: Pick<Profile, "full_name" | "phone"> | null;
  stats: Record<string, number>;
};
const amenityOptions = [
  "Wi-Fi",
  "Reliable water",
  "Security",
  "Parking",
  "Laundry",
  "Furnished",
  "Kitchen",
  "Hot water",
];
export function ManagementDashboard({
  mode,
  state,
  onState,
}: {
  mode: Mode;
  state: State;
  onState: (s: State) => void;
}) {
  const { user } = useAuth();
  const fetchData = useServerFn(actions.getManagementData);
  const client = useQueryClient();
  const legacyPage = Math.max(0, Math.floor(state.page ?? 0));
  const propertiesPage = Math.max(0, Math.floor(state.propertiesPage ?? legacyPage));
  const enquiriesPage = Math.max(0, Math.floor(state.enquiriesPage ?? legacyPage));
  const usersPage = Math.max(0, Math.floor(state.usersPage ?? legacyPage));
  const status = ["pending", "approved", "rejected", "inactive"].includes(state.status ?? "")
    ? state.status
    : undefined;
  const query = useQuery({
    queryKey: ["management", user?.id, mode, propertiesPage, enquiriesPage, status],
    queryFn: () =>
      fetchData({
        data: { mode, propertiesPage, enquiriesPage, ...(status ? { status } : {}) },
      }),
    enabled: !!user,
    retry: false,
  });
  const [editing, setEditing] = useState<Property | null>(null);
  const moderate = useServerFn(actions.moderateProperty);
  const setAvailability = useServerFn(actions.updateManagedAvailability);
  const remove = useServerFn(actions.deleteManagedProperty);
  const enquiry = useServerFn(actions.updateManagedEnquiry);
  const refresh = async () => {
    await Promise.all(
      ["management", "properties", "property", "student-dashboard", "admin-users", "my-roles"].map(
        (key) => client.invalidateQueries({ queryKey: [key] }),
      ),
    );
  };
  const mutation = useMutation({
    mutationFn: async (a: MutationAction) => {
      if (a.kind === "delete") return remove({ data: { id: a.id } });
      if (a.kind === "moderate")
        return moderate({
          data: { id: a.id, status: a.status as "approved" | "rejected" | "inactive" },
        });
      if (a.kind === "availability")
        return setAvailability({
          data: { id: a.id, availability: a.status as "available" | "limited" | "unavailable" },
        });
      return enquiry({
        data: { id: a.id, status: a.status as "reviewing" | "responded" | "closed" },
      });
    },
    onSuccess: async (_result, action) => {
      toast.success(
        action.kind === "availability"
          ? "Availability updated. This listing is pending administrator review."
          : "Changes saved.",
      );
      await refresh();
    },
    onError: (e) => toast.error(e.message),
  });
  const tabs =
    mode === "admin"
      ? ["overview", "properties", "enquiries", "users", "plots"]
      : ["overview", "properties", "add-property", "enquiries"];
  const { activeSection, scrollToSection } = useSectionNavigation(
    tabs,
    "management-dashboard-sections",
  );
  if (mode === "landlord") {
    return (
      <LandlordWorkspace
        data={query.data}
        loading={query.isPending}
        error={query.error}
        refetch={() => void query.refetch()}
        state={state}
        onState={onState}
        page={propertiesPage}
        enquiriesPage={enquiriesPage}
        editing={editing}
        setEditing={setEditing}
        mutationPending={mutation.isPending}
        onMutation={(action) => mutation.mutate(action)}
        onRefresh={refresh}
      />
    );
  }
  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <main className="mx-auto max-w-7xl px-5 py-10 sm:px-8 lg:px-10">
        <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-primary">
          NESTLY management
        </p>
        <h1 className="mt-3 text-4xl font-extrabold tracking-[-0.05em] sm:text-5xl">
          {mode === "admin" ? "Admin dashboard" : "Landlord dashboard"}
        </h1>
        <p className="mt-3 text-sm text-muted-foreground">
          {mode === "admin"
            ? "Oversee landlord listings, enquiries, plots and registered accounts."
            : "Manage your property submissions, photographs and tenant enquiries."}
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <DashboardSignOutButton />
          <Button asChild variant="outline" className="rounded-full">
            <Link to="/dashboard">Tenant dashboard</Link>
          </Button>
          {mode === "admin" && (
            <Button asChild variant="outline" className="rounded-full">
              <Link to="/landlord/dashboard">Landlord dashboard</Link>
            </Button>
          )}
          <Button asChild variant="ghost" className="rounded-full">
            <Link to="/settings">Account settings</Link>
          </Button>
        </div>
        <nav
          aria-label={`${mode === "admin" ? "Admin" : "Landlord"} dashboard sections`}
          className="sticky top-0 z-30 -mx-5 mt-8 flex gap-2 overflow-x-auto border-b border-border bg-background/95 px-5 pb-3 pt-3 backdrop-blur-md sm:-mx-8 sm:px-8 lg:-mx-10 lg:px-10"
        >
          {tabs.map((t) => (
            <Button
              key={t}
              type="button"
              aria-current={activeSection === t ? "location" : undefined}
              variant={activeSection === t ? "default" : "ghost"}
              className="shrink-0 rounded-full capitalize"
              onClick={() => {
                if (t !== "properties") setEditing(null);
                scrollToSection(t);
              }}
            >
              {t.replaceAll("-", " ")}
            </Button>
          ))}
        </nav>
        <div id="management-dashboard-sections" className="grid gap-8 py-8">
          {query.isPending ? (
            <p role="status">Loading dashboard…</p>
          ) : query.error ? (
            <div role="alert" className="rounded-3xl border border-border bg-card p-6">
              <p>{query.error.message}</p>
              <Button className="mt-4" onClick={() => void query.refetch()}>
                Try again
              </Button>
            </div>
          ) : (
            query.data && (
              <>
                <section id="overview" className="scroll-mt-24">
                  <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {Object.entries(query.data.stats).map(([name, value]) => (
                      <div key={name} className="rounded-3xl border border-border bg-card p-6">
                        <p className="capitalize text-muted-foreground">{name}</p>
                        <p className="mt-3 text-3xl font-extrabold">{value}</p>
                      </div>
                    ))}
                  </div>
                  <DashboardSection title="Platform activity">
                    <p className="text-muted-foreground">
                      {query.data.enquiryTotal} enquiries. Listing totals above come from current
                      records.
                    </p>
                    <Button
                      className="mt-5 rounded-full"
                      onClick={() => scrollToSection("properties")}
                    >
                      Manage properties
                    </Button>
                  </DashboardSection>
                </section>
                <section id="properties" className="scroll-mt-24">
                  <DashboardSection title="Properties">
                    {editing ? (
                      <PropertyEditor
                        key={editing.id}
                        property={editing}
                        plots={query.data.plots}
                        onSaved={async () => {
                          setEditing(null);
                          await refresh();
                          scrollToSection("properties");
                        }}
                      />
                    ) : (
                      <>
                        <div className="mb-6 max-w-xs">
                          <Choice
                            label="Listing status"
                            value={status ?? "all"}
                            options={["all", "pending", "approved", "rejected", "inactive"]}
                            onChange={(value) =>
                              onState({
                                ...state,
                                status: value === "all" ? undefined : value,
                                page: undefined,
                                propertiesPage: 0,
                              })
                            }
                          />
                        </div>
                        {!query.data.properties.length ? (
                          <Empty text="No properties submitted yet." />
                        ) : (
                          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                            {query.data.properties.map((p) => (
                              <article
                                key={p.id}
                                className="overflow-hidden rounded-3xl border border-border bg-card"
                              >
                                <PropertyArt property={p} />
                                <div className="p-5">
                                  <p className="text-xs font-bold uppercase text-primary">
                                    {p.moderation_status} · {p.availability}
                                  </p>
                                  <h2 className="mt-2 text-xl font-extrabold">{p.title}</h2>
                                  <p className="mt-2 text-sm text-muted-foreground">
                                    {p.neighborhood}, {p.city}
                                  </p>
                                  <p className="mt-3 font-bold">
                                    {formatKes(p.monthly_rent_kes)} / month
                                  </p>
                                  <p className="mt-2 text-sm text-muted-foreground">
                                    Deposit: {formatKes(p.deposit_kes)}
                                  </p>
                                  <p className="mt-3 whitespace-pre-line text-sm leading-6 text-muted-foreground">
                                    {p.description}
                                  </p>
                                  <p className="mt-3 text-sm">
                                    Amenities: {p.amenities.join(", ") || "None listed"}
                                  </p>
                                  <p className="mt-2 text-sm">
                                    Plot:{" "}
                                    {query.data.plots.find((plot) => plot.id === p.plot_id)?.name ??
                                      "Not assigned"}
                                  </p>
                                  <div className="mt-5 flex flex-wrap gap-2">
                                    <Button variant="outline" onClick={() => setEditing(p)}>
                                      Edit property
                                    </Button>
                                    <Button
                                      disabled={mutation.isPending}
                                      variant="destructive"
                                      onClick={() => {
                                        if (
                                          window.confirm(
                                            "Delete this listing and its photographs? This also removes linked enquiries and saved references.",
                                          )
                                        )
                                          mutation.mutate({ kind: "delete", id: p.id });
                                      }}
                                    >
                                      Delete listing
                                    </Button>
                                    {mode === "admin" &&
                                      ["approved", "rejected", "inactive"].map((s) => (
                                        <Button
                                          key={s}
                                          disabled={mutation.isPending}
                                          variant="outline"
                                          onClick={() =>
                                            mutation.mutate({
                                              kind: "moderate",
                                              id: p.id,
                                              status: s,
                                            })
                                          }
                                        >
                                          {s === "approved"
                                            ? "Approve"
                                            : s === "rejected"
                                              ? "Reject"
                                              : "Deactivate"}
                                        </Button>
                                      ))}
                                  </div>
                                </div>
                              </article>
                            ))}
                          </div>
                        )}
                        <Pagination
                          page={propertiesPage}
                          total={query.data.total}
                          onPage={(p) => onState({ ...state, page: undefined, propertiesPage: p })}
                        />
                      </>
                    )}
                  </DashboardSection>
                </section>
                {mode === "landlord" && (
                  <section id="add-property" className="scroll-mt-24">
                    <PropertyEditor
                      key="new-property"
                      property={null}
                      plots={query.data.plots}
                      onSaved={async () => {
                        await refresh();
                        scrollToSection("properties");
                      }}
                    />
                  </section>
                )}
                <section id="enquiries" className="scroll-mt-24">
                  <DashboardSection title="Enquiries">
                    <>
                      {!query.data.enquiries.length ? (
                        <Empty text="No enquiries yet." />
                      ) : (
                        <div className="grid gap-4">
                          {query.data.enquiries.map((e) => (
                            <DashboardSection
                              key={e.id}
                              title={e.property?.title ?? "Property enquiry"}
                            >
                              <p className="whitespace-pre-line text-sm leading-7">{e.message}</p>
                              <p className="mt-3 text-sm text-muted-foreground">
                                {new Date(e.created_at).toLocaleDateString("en-KE")} · {e.status}
                              </p>
                              <p className="mt-3 text-sm">
                                Email: {e.contact.email ?? "Not shared"} · Phone:{" "}
                                {e.contact.phone ?? "Not shared"}
                              </p>
                              <div className="mt-4 flex flex-wrap gap-2">
                                {["reviewing", "responded", "closed"].map((s) => (
                                  <Button
                                    key={s}
                                    variant="outline"
                                    disabled={mutation.isPending}
                                    onClick={() =>
                                      mutation.mutate({ kind: "enquiry", id: e.id, status: s })
                                    }
                                  >
                                    {s === "reviewing"
                                      ? "Review"
                                      : s === "responded"
                                        ? "Mark responded"
                                        : "Close enquiry"}
                                  </Button>
                                ))}
                              </div>
                            </DashboardSection>
                          ))}
                        </div>
                      )}
                      <Pagination
                        page={enquiriesPage}
                        total={query.data.enquiryTotal}
                        onPage={(p) => onState({ ...state, page: undefined, enquiriesPage: p })}
                      />
                    </>
                  </DashboardSection>
                </section>
                {mode === "admin" && (
                  <section id="users" className="scroll-mt-24">
                    <AdminUsers
                      page={usersPage}
                      onPage={(p) => onState({ ...state, usersPage: p })}
                    />
                  </section>
                )}
                {mode === "admin" && (
                  <section id="plots" className="scroll-mt-24">
                    <Plots plots={query.data.plots} onSaved={refresh} />
                  </section>
                )}
              </>
            )
          )}
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
function LandlordWorkspace({
  data,
  loading,
  error,
  refetch,
  state,
  onState,
  page,
  enquiriesPage,
  editing,
  setEditing,
  mutationPending,
  onMutation,
  onRefresh,
}: {
  data: ManagementData | undefined;
  loading: boolean;
  error: Error | null;
  refetch: () => void;
  state: State;
  onState: (state: State) => void;
  page: number;
  enquiriesPage: number;
  editing: Property | null;
  setEditing: (property: Property | null) => void;
  mutationPending: boolean;
  onMutation: (action: MutationAction) => void;
  onRefresh: () => Promise<void>;
}) {
  const { user } = useAuth();
  const section = [
    "overview",
    "properties",
    "add-property",
    "enquiries",
    "profile-settings",
  ].includes(state.tab ?? "")
    ? state.tab!
    : "overview";
  const navigateSection = (tab: string) => {
    setEditing(null);
    onState({ ...state, tab });
  };
  const navItems = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "properties", label: "My Properties", icon: Building2 },
    { id: "add-property", label: "Add Property", icon: CirclePlus },
    { id: "enquiries", label: "Enquiries", icon: MessageCircle },
    { id: "profile-settings", label: "Profile & Settings", icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <main className="mx-auto max-w-7xl px-5 py-10 sm:px-8 lg:px-10">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-primary">
              NESTLY landlord workspace
            </p>
            <h1 className="mt-3 text-4xl font-extrabold tracking-[-0.05em] sm:text-5xl">
              Landlord dashboard
            </h1>
            <p className="mt-3 text-sm text-muted-foreground">
              {data?.profile?.full_name || user?.user_metadata.full_name || user?.email}
              {user?.email && data?.profile?.full_name ? ` · ${user.email}` : ""}
            </p>
          </div>
          <DashboardSignOutButton />
        </div>

        <details className="group mt-7 rounded-3xl border border-border bg-card p-4 lg:hidden">
          <summary className="cursor-pointer list-none text-sm font-bold">
            {navItems.find((item) => item.id === section)?.label ?? "Dashboard menu"}
          </summary>
          <nav className="mt-4 grid gap-2 sm:grid-cols-2" aria-label="Landlord dashboard">
            {navItems.map((item) => (
              <LandlordNavButton
                key={item.id}
                item={item}
                active={section === item.id}
                onClick={() => navigateSection(item.id)}
              />
            ))}
            <DashboardSignOutButton />
          </nav>
        </details>

        <div className="mt-7 grid gap-8 lg:grid-cols-[240px_minmax(0,1fr)]">
          <aside className="hidden lg:block">
            <nav
              aria-label="Landlord dashboard"
              className="sticky top-6 grid gap-2 rounded-3xl border border-border bg-card p-4"
            >
              <p className="px-3 py-2 text-xs font-extrabold uppercase tracking-[0.16em] text-muted-foreground">
                Workspace
              </p>
              {navItems.map((item) => (
                <LandlordNavButton
                  key={item.id}
                  item={item}
                  active={section === item.id}
                  onClick={() => navigateSection(item.id)}
                />
              ))}
              <div className="mt-2 border-t border-border pt-3">
                <DashboardSignOutButton />
              </div>
            </nav>
          </aside>

          <div className="min-w-0">
            {loading ? (
              <p role="status" className="rounded-3xl border border-border bg-card p-6">
                Loading your landlord workspace…
              </p>
            ) : error ? (
              <div role="alert" className="rounded-3xl border border-border bg-card p-6">
                <p>{error.message}</p>
                <Button className="mt-4 rounded-full" onClick={refetch}>
                  Try again
                </Button>
              </div>
            ) : data ? (
              <>
                {section === "overview" && (
                  <div className="grid gap-6">
                    <section className="rounded-3xl bg-hero p-6 sm:p-8">
                      <p className="font-accent text-4xl text-primary">welcome to your workspace</p>
                      <h2 className="mt-2 text-3xl font-extrabold tracking-tight">
                        Hello, {data.profile?.full_name.split(" ")[0] || "there"}.
                      </h2>
                      <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
                        Manage your NESTLY properties, review genuine tenant enquiries and keep your
                        listings up to date.
                      </p>
                      <Button
                        className="mt-5 rounded-full"
                        onClick={() => navigateSection("add-property")}
                      >
                        <CirclePlus /> Add Property
                      </Button>
                    </section>
                    <DashboardSection title="Recent property activity">
                      {data.properties.length ? (
                        <div className="grid gap-3">
                          {data.properties.slice(0, 3).map((property) => (
                            <div
                              key={property.id}
                              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border p-4"
                            >
                              <div>
                                <p className="font-bold">{property.title}</p>
                                <p className="mt-1 text-sm text-muted-foreground">
                                  {property.neighborhood}, {property.city} ·{" "}
                                  {formatKes(property.monthly_rent_kes)} / month
                                </p>
                              </div>
                              <span className="rounded-full bg-secondary px-3 py-1 text-xs font-bold capitalize">
                                {property.moderation_status}
                              </span>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <Empty text="Your submitted properties will appear here." />
                      )}
                    </DashboardSection>
                    <DashboardSection title="Recent enquiries">
                      {data.enquiries.length ? (
                        <div className="grid gap-3">
                          {data.enquiries.slice(0, 3).map((enquiry) => (
                            <div key={enquiry.id} className="rounded-2xl border border-border p-4">
                              <p className="font-bold">
                                {enquiry.property?.title ?? "Property enquiry"}
                              </p>
                              <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">
                                {enquiry.message}
                              </p>
                              <p className="mt-2 text-xs text-muted-foreground">
                                {new Date(enquiry.created_at).toLocaleDateString("en-KE")} ·{" "}
                                {enquiry.status}
                              </p>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <Empty text="New tenant enquiries will appear here." />
                      )}
                      <Button
                        variant="outline"
                        className="mt-4 rounded-full"
                        onClick={() => navigateSection("enquiries")}
                      >
                        View enquiries
                      </Button>
                    </DashboardSection>
                  </div>
                )}

                {section === "properties" && (
                  <DashboardSection
                    title="My Properties"
                    action={
                      <Button
                        className="rounded-full"
                        onClick={() => navigateSection("add-property")}
                      >
                        <CirclePlus /> Add Property
                      </Button>
                    }
                  >
                    {editing ? (
                      <PropertyEditor
                        key={editing.id}
                        property={editing}
                        plots={data.plots}
                        onSaved={async () => {
                          setEditing(null);
                          await onRefresh();
                        }}
                      />
                    ) : data.properties.length ? (
                      <div className="grid gap-6 md:grid-cols-2">
                        {data.properties.map((property) => {
                          const publicListing =
                            property.moderation_status === "approved" &&
                            property.is_published &&
                            !property.is_demo;
                          return (
                            <article
                              key={property.id}
                              className="overflow-hidden rounded-3xl border border-border bg-card shadow-2xl shadow-background/20"
                            >
                              <PropertyArt property={property} />
                              <div className="grid gap-3 p-5">
                                <div className="flex flex-wrap gap-2">
                                  <span className="rounded-full bg-secondary px-3 py-1 text-xs font-bold capitalize">
                                    {property.moderation_status}
                                  </span>
                                  <span className="rounded-full bg-secondary px-3 py-1 text-xs font-bold capitalize">
                                    {property.availability}
                                  </span>
                                </div>
                                <div>
                                  <h2 className="text-lg font-extrabold">{property.title}</h2>
                                  <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
                                    <MapPin className="size-4 text-primary" />
                                    {property.neighborhood}, {property.city}
                                  </p>
                                </div>
                                <p className="text-xl font-extrabold">
                                  {formatKes(property.monthly_rent_kes)}
                                  <span className="text-xs font-normal text-muted-foreground">
                                    {" "}
                                    / month
                                  </span>
                                </p>
                                <div>
                                  <Label htmlFor={`availability-${property.id}`}>
                                    Update availability
                                  </Label>
                                  <Select
                                    value={property.availability}
                                    onValueChange={(availability) =>
                                      onMutation({
                                        kind: "availability",
                                        id: property.id,
                                        status: availability,
                                      })
                                    }
                                    disabled={mutationPending}
                                  >
                                    <SelectTrigger
                                      id={`availability-${property.id}`}
                                      className="mt-2 rounded-2xl"
                                    >
                                      <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                      {["available", "limited", "unavailable"].map((item) => (
                                        <SelectItem key={item} value={item}>
                                          {item}
                                        </SelectItem>
                                      ))}
                                    </SelectContent>
                                  </Select>
                                </div>
                                <div className="flex flex-wrap gap-2">
                                  {publicListing ? (
                                    <Button
                                      asChild
                                      size="sm"
                                      variant="outline"
                                      className="rounded-full"
                                    >
                                      <Link
                                        to="/properties/$slug"
                                        params={{ slug: property.slug }}
                                        target="_blank"
                                        rel="noreferrer"
                                      >
                                        View property <ExternalLink />
                                      </Link>
                                    </Button>
                                  ) : (
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      disabled
                                      className="rounded-full"
                                    >
                                      Awaiting approval
                                    </Button>
                                  )}
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    className="rounded-full"
                                    onClick={() => setEditing(property)}
                                  >
                                    <Pencil /> Edit & photos
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="destructive"
                                    disabled={mutationPending}
                                    className="rounded-full"
                                    onClick={() => {
                                      if (
                                        window.confirm(
                                          "Delete this property and its photographs? This also removes linked enquiries and saved references.",
                                        )
                                      )
                                        onMutation({ kind: "delete", id: property.id });
                                    }}
                                  >
                                    <Trash2 /> Delete
                                  </Button>
                                </div>
                              </div>
                            </article>
                          );
                        })}
                      </div>
                    ) : (
                      <Empty text="You have not submitted any properties yet." />
                    )}
                    {!editing && (
                      <Pagination
                        page={page}
                        total={data.total}
                        onPage={(nextPage) =>
                          onState({ ...state, page: undefined, propertiesPage: nextPage })
                        }
                      />
                    )}
                  </DashboardSection>
                )}

                {section === "add-property" && (
                  <div className="grid gap-5">
                    <PropertyEditor
                      key="new-property"
                      property={null}
                      plots={data.plots}
                      onSaved={async () => {
                        await onRefresh();
                        navigateSection("properties");
                      }}
                    />
                    <p className="rounded-2xl border border-border bg-secondary p-4 text-sm leading-6 text-muted-foreground">
                      The current property record supports town/city and neighbourhood only. County
                      and map coordinates cannot be saved until the database schema is extended.
                    </p>
                  </div>
                )}

                {section === "enquiries" && (
                  <DashboardSection title="Enquiries">
                    {data.enquiries.length ? (
                      <div className="grid gap-4">
                        {data.enquiries.map((enquiry) => (
                          <article
                            key={enquiry.id}
                            className="rounded-3xl border border-border bg-background p-5"
                          >
                            <div className="flex flex-wrap items-start justify-between gap-3">
                              <div>
                                <h2 className="font-extrabold">
                                  {enquiry.property?.title ?? "Property enquiry"}
                                </h2>
                                <p className="mt-1 text-xs text-muted-foreground">
                                  Tenant enquiry ·{" "}
                                  {new Date(enquiry.created_at).toLocaleDateString("en-KE")}
                                </p>
                              </div>
                              <span className="rounded-full bg-secondary px-3 py-1 text-xs font-bold capitalize">
                                {enquiry.status}
                              </span>
                            </div>
                            <p className="mt-4 whitespace-pre-line text-sm leading-7">
                              {enquiry.message}
                            </p>
                            <p className="mt-3 text-sm text-muted-foreground">
                              Contact: {enquiry.contact.email ?? "Email not shared"} ·{" "}
                              {enquiry.contact.phone ?? "Phone not shared"}
                            </p>
                            <div className="mt-4 flex flex-wrap gap-2">
                              {["reviewing", "responded", "closed"].map((status) => (
                                <Button
                                  key={status}
                                  variant="outline"
                                  size="sm"
                                  className="rounded-full"
                                  disabled={mutationPending}
                                  onClick={() =>
                                    onMutation({ kind: "enquiry", id: enquiry.id, status })
                                  }
                                >
                                  {status === "reviewing"
                                    ? "Mark reviewing"
                                    : status === "responded"
                                      ? "Mark responded"
                                      : "Close"}
                                </Button>
                              ))}
                            </div>
                          </article>
                        ))}
                      </div>
                    ) : (
                      <Empty text="No enquiries have been sent for your properties yet." />
                    )}
                    <Pagination
                      page={enquiriesPage}
                      total={data.enquiryTotal}
                      onPage={(nextPage) =>
                        onState({ ...state, page: undefined, enquiriesPage: nextPage })
                      }
                    />
                    <p className="mt-4 rounded-2xl border border-border bg-secondary p-4 text-xs leading-5 text-muted-foreground">
                      Tenant names and private contact details are not exposed. Contact details
                      appear only when the tenant has chosen to share them.
                    </p>
                    <p className="mt-3 rounded-2xl border border-border bg-secondary p-4 text-xs leading-5 text-muted-foreground">
                      Automatic WhatsApp delivery is not active. The current schema has no landlord
                      WhatsApp number or delivery status, and no WhatsApp Business API credentials
                      are configured.
                    </p>
                  </DashboardSection>
                )}

                {section === "profile-settings" && (
                  <LandlordSettings profile={data.profile} email={user?.email ?? ""} />
                )}
              </>
            ) : null}
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}

function LandlordNavButton({
  item,
  active,
  onClick,
}: {
  item: { id: string; label: string; icon: typeof LayoutDashboard };
  active: boolean;
  onClick: () => void;
}) {
  const Icon = item.icon;
  return (
    <Button
      type="button"
      variant={active ? "default" : "ghost"}
      aria-current={active ? "page" : undefined}
      className="w-full justify-start rounded-2xl"
      onClick={onClick}
    >
      <Icon /> {item.label}
    </Button>
  );
}

function LandlordSettings({
  profile,
  email,
}: {
  profile: ManagementData["profile"];
  email: string;
}) {
  const client = useQueryClient();
  const update = useServerFn(updateMyProfile);
  const [fullName, setFullName] = useState(profile?.full_name ?? "");
  const mutation = useMutation({
    mutationFn: () => update({ data: { fullName } }),
    onSuccess: async () => {
      toast.success("Your profile was updated.");
      await client.invalidateQueries({ queryKey: ["management"] });
    },
    onError: (saveError) => toast.error(saveError.message),
  });
  return (
    <div className="grid gap-6">
      <DashboardSection title="Profile & Settings">
        <form
          className="grid gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            mutation.mutate();
          }}
        >
          <div>
            <Label htmlFor="landlord-full-name">Full name</Label>
            <Input
              id="landlord-full-name"
              required
              minLength={2}
              maxLength={100}
              value={fullName}
              onChange={(event) => setFullName(event.target.value)}
              className="mt-2 rounded-2xl"
            />
          </div>
          <div>
            <Label htmlFor="landlord-email">Email address</Label>
            <Input id="landlord-email" value={email} readOnly className="mt-2 rounded-2xl" />
          </div>
          <Button
            type="submit"
            disabled={mutation.isPending || fullName.trim().length < 2}
            className="w-fit rounded-full"
          >
            {mutation.isPending ? "Saving…" : "Save profile"}
          </Button>
        </form>
      </DashboardSection>
      <PhoneSection profile={profile} showCountryCodeSelector />
      <DashboardSection title="Password & security">
        <p className="text-sm leading-6 text-muted-foreground">
          Manage your password through NESTLY’s existing account recovery flow.
        </p>
        <Button asChild variant="outline" className="mt-4 rounded-full">
          <Link to="/forgot-password">Reset password</Link>
        </Button>
      </DashboardSection>
      <p className="rounded-2xl border border-border bg-secondary p-4 text-sm leading-6 text-muted-foreground">
        A separate WhatsApp number cannot be saved yet because the current profile schema only
        stores the account phone. WhatsApp delivery will remain disabled until a private WhatsApp
        field and server-side API configuration are added.
      </p>
    </div>
  );
}

function Empty({ text }: { text: string }) {
  return (
    <div className="rounded-3xl border border-dashed border-border p-12 text-center text-muted-foreground">
      {text}
    </div>
  );
}
function Pagination({
  page,
  total,
  onPage,
}: {
  page: number;
  total: number;
  onPage: (p: number) => void;
}) {
  return (
    <div className="mt-6 flex items-center gap-4">
      <Button variant="outline" disabled={page <= 0} onClick={() => onPage(page - 1)}>
        Previous page
      </Button>
      <span className="text-sm text-muted-foreground">
        Page {page + 1} · {total} records
      </span>
      <Button
        variant="outline"
        disabled={(page + 1) * 20 >= total}
        onClick={() => onPage(page + 1)}
      >
        Next page
      </Button>
    </div>
  );
}
function Choice({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: string[];
  onChange: (v: string) => void;
}) {
  return (
    <div>
      <Label>{label}</Label>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger aria-label={label} className="mt-2 w-full rounded-2xl">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map((o) => (
            <SelectItem key={o} value={o}>
              {o}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
function PropertyEditor({
  property,
  plots,
  onSaved,
}: {
  property: Property | null;
  plots: { id: string; name: string }[];
  onSaved: () => Promise<void>;
}) {
  const [title, setTitle] = useState(property?.title ?? "");
  const [description, setDescription] = useState(property?.description ?? "");
  const [city, setCity] = useState(property?.city ?? "");
  const [area, setArea] = useState(property?.neighborhood ?? "");
  const [rent, setRent] = useState(property?.monthly_rent_kes.toString() ?? "");
  const [deposit, setDeposit] = useState(property?.deposit_kes.toString() ?? "0");
  const [type, setType] = useState(property?.accommodation_type ?? "Studio");
  const [availability, setAvailability] = useState(property?.availability ?? "available");
  const [plot, setPlot] = useState(property?.plot_id ?? "none");
  const [amenities, setAmenities] = useState(
    property?.amenities.filter((amenity) => amenityOptions.includes(amenity)) ?? [],
  );
  const [otherAmenities, setOtherAmenities] = useState(
    property?.amenities.filter((amenity) => !amenityOptions.includes(amenity)).join(", ") ?? "",
  );
  const [files, setFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<{ file: File; url: string }[]>([]);
  const previewUrls = useRef(new Set<string>());
  const [removed, setRemoved] = useState<string[]>([]);
  const save = useServerFn(actions.saveManagedProperty);
  const attach = useServerFn(actions.attachPropertyPhoto);
  const removePhoto = useServerFn(actions.removePropertyPhoto);
  const { user } = useAuth();
  const [savedId, setSavedId] = useState(property?.id);
  useEffect(
    () => () => {
      previewUrls.current.forEach((url) => URL.revokeObjectURL(url));
      previewUrls.current.clear();
    },
    [],
  );
  const mutation = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error("Sign in to submit properties.");
      if (
        files.some(
          (f) =>
            f.size > 10 * 1024 * 1024 ||
            !["image/jpeg", "image/png", "image/webp"].includes(f.type),
        )
      )
        throw new Error("Use JPEG, PNG or WebP photos, up to 10 MB each.");
      if ((property?.property_images?.length ?? 0) - removed.length + files.length > 12)
        throw new Error("Use up to 12 photos per property.");
      const result = await save({
        data: {
          ...(savedId ? { id: savedId } : {}),
          title,
          description,
          city,
          neighborhood: area,
          accommodation_type: type as "Studio",
          monthly_rent_kes: Number(rent),
          deposit_kes: Number(deposit),
          plot_id: plot === "none" ? null : plot,
          amenities: [
            ...amenities,
            ...otherAmenities
              .split(",")
              .map((a) => a.trim())
              .filter(Boolean),
          ],
          availability: availability as "available",
        },
      });
      setSavedId(result.id);
      for (const id of removed) await removePhoto({ data: { id } });
      setRemoved([]);
      for (const file of files) {
        const path = `${property?.owner_id ?? user.id}/${result.id}/${crypto.randomUUID()}.${file.type === "image/jpeg" ? "jpg" : file.type === "image/png" ? "png" : "webp"}`;
        const upload = await supabase.storage
          .from("property-photos")
          .upload(path, file, { contentType: file.type });
        if (upload.error)
          throw new Error("Listing saved, but a photo upload failed. Please retry.");
        try {
          await attach({ data: { propertyId: result.id, path, alt: title } });
        } catch (e) {
          await supabase.storage.from("property-photos").remove([path]);
          throw e;
        }
        const preview = previews.find((item) => item.file === file);
        if (preview) {
          URL.revokeObjectURL(preview.url);
          previewUrls.current.delete(preview.url);
        }
        setPreviews((current) => current.filter((item) => item.file !== file));
        setFiles((current) => current.filter((f) => f !== file));
      }
    },
    onSuccess: async () => {
      toast.success("Property saved for review.");
      await onSaved();
    },
    onError: (e) => toast.error(e.message),
  });
  return (
    <DashboardSection title={property ? "Edit property" : "Add property"}>
      <p className="mb-5 text-sm text-muted-foreground">
        Changes and photographs are submitted for administrator review before appearing publicly.
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          mutation.mutate();
        }}
        className="grid gap-5"
      >
        <fieldset className="grid gap-4 rounded-2xl border border-border p-4 sm:grid-cols-2">
          <legend className="px-2 text-xs font-extrabold uppercase tracking-[0.16em] text-primary">
            Property information
          </legend>
          <div>
            <Label htmlFor="property-title">Property name</Label>
            <Input
              id="property-title"
              required
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              maxLength={160}
              className="mt-2 rounded-2xl"
            />
          </div>
          <Choice
            label="Property type"
            value={type}
            options={["Studio", "Bedsitter", "One-bedroom", "Private room", "Shared room"]}
            onChange={setType}
          />
          <div className="sm:col-span-2">
            <Label htmlFor="property-description">Description</Label>
            <Textarea
              id="property-description"
              required
              minLength={10}
              maxLength={5000}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              className="mt-2"
            />
          </div>
        </fieldset>
        <fieldset className="grid gap-4 rounded-2xl border border-border p-4 sm:grid-cols-2">
          <legend className="px-2 text-xs font-extrabold uppercase tracking-[0.16em] text-primary">
            Pricing & availability
          </legend>
          {[
            { id: "property-rent", label: "Monthly rent (KSh)", value: rent, set: setRent, min: 1 },
            {
              id: "property-deposit",
              label: "Deposit (KSh)",
              value: deposit,
              set: setDeposit,
              min: 0,
            },
          ].map((field) => (
            <div key={field.id}>
              <Label htmlFor={field.id}>{field.label}</Label>
              <Input
                id={field.id}
                required
                type="number"
                min={field.min}
                value={field.value}
                onChange={(event) => field.set(event.target.value)}
                className="mt-2 rounded-2xl"
              />
            </div>
          ))}
          <Choice
            label="Availability"
            value={availability}
            options={["available", "limited", "unavailable"]}
            onChange={setAvailability}
          />
        </fieldset>
        <fieldset className="grid gap-4 rounded-2xl border border-border p-4 sm:grid-cols-2">
          <legend className="px-2 text-xs font-extrabold uppercase tracking-[0.16em] text-primary">
            Location
          </legend>
          <div>
            <Label htmlFor="property-city">Town or city</Label>
            <Input
              id="property-city"
              required
              value={city}
              onChange={(event) => setCity(event.target.value)}
              maxLength={80}
              className="mt-2 rounded-2xl"
            />
          </div>
          <div>
            <Label htmlFor="property-neighbourhood">Estate or neighbourhood</Label>
            <Input
              id="property-neighbourhood"
              required
              value={area}
              onChange={(event) => setArea(event.target.value)}
              maxLength={120}
              className="mt-2 rounded-2xl"
            />
          </div>
          <div>
            <Label htmlFor="property-plot">Plot information</Label>
            <Select value={plot} onValueChange={setPlot}>
              <SelectTrigger id="property-plot" className="mt-2 rounded-2xl">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">No plot assigned</SelectItem>
                {plots.map((item) => (
                  <SelectItem key={item.id} value={item.id}>
                    {item.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <p className="rounded-2xl bg-secondary p-4 text-xs leading-5 text-muted-foreground sm:col-span-2">
            County and map coordinates cannot be saved yet; the current properties table has no
            fields for them. The saved location remains town/city and neighbourhood.
          </p>
        </fieldset>
        <fieldset className="grid gap-4 rounded-2xl border border-border p-4">
          <legend className="px-2 text-xs font-extrabold uppercase tracking-[0.16em] text-primary">
            Amenities
          </legend>
          <div className="grid gap-3 sm:grid-cols-2">
            {amenityOptions.map((amenity) => (
              <label key={amenity} className="flex items-center gap-3 text-sm">
                <Checkbox
                  checked={amenities.includes(amenity)}
                  onCheckedChange={(checked) =>
                    setAmenities((current) =>
                      checked ? [...current, amenity] : current.filter((item) => item !== amenity),
                    )
                  }
                />
                {amenity}
              </label>
            ))}
          </div>
          <div>
            <Label htmlFor="property-other-amenities">Other amenities</Label>
            <Input
              id="property-other-amenities"
              value={otherAmenities}
              onChange={(event) => setOtherAmenities(event.target.value)}
              placeholder="Separate additional amenities with commas"
              className="mt-2 rounded-2xl"
            />
          </div>
        </fieldset>
        {!!property?.property_images?.length && (
          <div className="grid gap-4 rounded-2xl border border-border p-4 sm:grid-cols-3">
            <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-primary sm:col-span-3">
              Existing photographs
            </p>
            {property.property_images.map((image) => (
              <div key={image.id}>
                <img
                  src={image.image_url}
                  alt={image.alt_text || title}
                  width={400}
                  height={300}
                  loading="lazy"
                  className={`aspect-[4/3] w-full rounded-2xl object-cover ${removed.includes(image.id) ? "opacity-40 grayscale" : ""}`}
                />
                <Button
                  type="button"
                  variant="outline"
                  className="mt-2 rounded-full"
                  onClick={() =>
                    setRemoved((current) =>
                      current.includes(image.id)
                        ? current.filter((id) => id !== image.id)
                        : [...current, image.id],
                    )
                  }
                >
                  {removed.includes(image.id) ? "Keep photo" : "Remove photo"}
                </Button>
              </div>
            ))}
          </div>
        )}
        <div className="grid gap-4 rounded-2xl border border-border p-4">
          <Label htmlFor="property-photos">Add genuine property photographs</Label>
          <Input
            id="property-photos"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            onChange={(event) => {
              const incoming = Array.from(event.target.files ?? []);
              const unique = incoming.filter(
                (file) =>
                  !files.some(
                    (existing) =>
                      existing.name === file.name &&
                      existing.size === file.size &&
                      existing.lastModified === file.lastModified,
                  ),
              );
              const nextFiles = [...files, ...unique];
              if (
                (property?.property_images?.length ?? 0) - removed.length + nextFiles.length >
                12
              ) {
                toast.error("Use up to 12 photographs per property.");
                event.target.value = "";
                return;
              }
              const nextPreviews = unique.map((file) => {
                const url = URL.createObjectURL(file);
                previewUrls.current.add(url);
                return { file, url };
              });
              setFiles(nextFiles);
              setPreviews((current) => [...current, ...nextPreviews]);
              event.target.value = "";
            }}
            className="mt-2"
          />
          <p className="mt-2 text-xs text-muted-foreground">
            Add or replace up to 12 JPEG, PNG or WebP photographs, 10 MB each.
          </p>
          {previews.length > 0 && (
            <div className="grid gap-4 sm:grid-cols-3">
              {previews.map(({ file, url }) => (
                <div key={`${file.name}-${file.lastModified}`}>
                  <img
                    src={url}
                    alt={`Preview of ${file.name}`}
                    className="aspect-[4/3] w-full rounded-2xl object-cover"
                  />
                  <p className="mt-2 truncate text-xs text-muted-foreground">{file.name}</p>
                  <Button
                    type="button"
                    variant="outline"
                    className="mt-2 rounded-full"
                    onClick={() => {
                      URL.revokeObjectURL(url);
                      previewUrls.current.delete(url);
                      setPreviews((current) => current.filter((item) => item.url !== url));
                      setFiles((current) => current.filter((item) => item !== file));
                    }}
                  >
                    Remove photo
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>
        {mutation.error && (
          <p role="alert" className="text-destructive sm:col-span-2">
            {mutation.error.message}
          </p>
        )}
        <Button type="submit" disabled={mutation.isPending} className="w-fit rounded-full">
          {mutation.isPending ? "Saving…" : "Save property for review"}
        </Button>
      </form>
    </DashboardSection>
  );
}
function AdminUsers({ page, onPage }: { page: number; onPage: (p: number) => void }) {
  const { user } = useAuth();
  const client = useQueryClient();
  const fetchUsers = useServerFn(actions.getAdminUsers);
  const role = useServerFn(actions.manageLandlordRole);
  const account = useServerFn(actions.manageUserAccount);
  const query = useQuery({
    queryKey: ["admin-users", user?.id, page],
    queryFn: () => fetchUsers({ data: { page: page + 1 } }),
    retry: false,
  });
  const mutation = useMutation({
    mutationFn: (a: { userId: string; kind: "role" | "account"; value: boolean }) =>
      a.kind === "role"
        ? role({ data: { userId: a.userId, grant: a.value } })
        : account({ data: { userId: a.userId, suspended: a.value } }),
    onSuccess: async () => {
      toast.success("Account updated.");
      await client.invalidateQueries({ queryKey: ["admin-users"] });
    },
    onError: (e) => toast.error(e.message),
  });
  return (
    <DashboardSection title="Registered tenants and landlords">
      {query.isPending ? (
        <p role="status">Loading accounts…</p>
      ) : query.error ? (
        <div role="alert">
          <p>{query.error.message}</p>
          <Button onClick={() => void query.refetch()}>Try again</Button>
        </div>
      ) : (
        query.data && (
          <>
            <p className="mb-5 text-muted-foreground">{query.data.total} registered accounts</p>
            <div className="grid gap-4">
              {query.data.users.map((u) => {
                const suspended = !!u.bannedUntil && new Date(u.bannedUntil).getTime() > Date.now();
                return (
                  <div key={u.id} className="rounded-2xl border border-border p-4">
                    <h3 className="font-bold">{u.name || u.email}</h3>
                    <p className="break-all text-sm text-muted-foreground">{u.email}</p>
                    <p className="mt-2 text-sm">
                      {u.roles.join(", ") || "Tenant"} · {suspended ? "Suspended" : "Active"}
                      {u.request ? ` · Landlord request: ${u.request}` : ""}
                    </p>
                    {!u.roles.includes("admin") && u.id !== user?.id && (
                      <div className="mt-4 flex flex-wrap gap-2">
                        <Button
                          variant="outline"
                          disabled={mutation.isPending || suspended}
                          onClick={() =>
                            mutation.mutate({
                              userId: u.id,
                              kind: "role",
                              value: !u.roles.includes("landlord"),
                            })
                          }
                        >
                          {u.roles.includes("landlord")
                            ? "Remove landlord access"
                            : "Grant landlord access"}
                        </Button>
                        <Button
                          variant="outline"
                          disabled={mutation.isPending}
                          onClick={() => {
                            if (
                              window.confirm(
                                `${suspended ? "Restore" : "Suspend"} access for ${u.email}?`,
                              )
                            )
                              mutation.mutate({ userId: u.id, kind: "account", value: !suspended });
                          }}
                        >
                          {suspended ? "Restore account" : "Suspend account"}
                        </Button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
            <Pagination page={page} total={query.data.total} onPage={onPage} />
          </>
        )
      )}
    </DashboardSection>
  );
}
function Plots({
  plots,
  onSaved,
}: {
  plots: { id: string; name: string }[];
  onSaved: () => Promise<void>;
}) {
  const save = useServerFn(actions.savePlot);
  const [name, setName] = useState("");
  const [editing, setEditing] = useState<string | undefined>();
  const mutation = useMutation({
    mutationFn: (a: { id?: string; name: string; remove?: boolean }) => save({ data: a }),
    onSuccess: async () => {
      setName("");
      setEditing(undefined);
      toast.success("Plot saved.");
      await onSaved();
    },
    onError: (e) => toast.error(e.message),
  });
  return (
    <DashboardSection title="Manage plots">
      <form
        className="mb-6 flex flex-col gap-3 sm:flex-row"
        onSubmit={(e) => {
          e.preventDefault();
          mutation.mutate({ ...(editing ? { id: editing } : {}), name });
        }}
      >
        <div className="flex-1">
          <Label htmlFor="plot-name">Plot name</Label>
          <Input
            id="plot-name"
            required
            minLength={2}
            maxLength={80}
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="mt-2"
          />
        </div>
        <Button className="sm:mt-auto" type="submit" disabled={mutation.isPending}>
          {editing ? "Save plot" : "Add plot"}
        </Button>
      </form>
      <div className="grid gap-3">
        {plots.map((p) => (
          <div
            key={p.id}
            className="flex flex-wrap items-center gap-3 rounded-2xl border border-border p-4"
          >
            <span className="mr-auto font-bold">{p.name}</span>
            <Button
              variant="outline"
              onClick={() => {
                setEditing(p.id);
                setName(p.name);
              }}
            >
              Rename plot
            </Button>
            <Button
              variant="outline"
              disabled={mutation.isPending}
              onClick={() => {
                if (window.confirm("Remove this plot? Listings will become unassigned."))
                  mutation.mutate({ id: p.id, name: p.name, remove: true });
              }}
            >
              Remove plot
            </Button>
          </div>
        ))}
      </div>
    </DashboardSection>
  );
}
