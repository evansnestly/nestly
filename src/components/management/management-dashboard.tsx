import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { useAuth } from "@/lib/auth-context";
import { supabase } from "@/integrations/supabase/client";
import type { Property } from "@/lib/types";
import * as actions from "@/lib/management.functions";
import { DashboardSignOutButton, SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { DashboardSection } from "@/components/dashboard/dashboard-shell";
import { useSectionNavigation } from "@/hooks/use-section-navigation";
import { PropertyArt } from "@/components/properties/property-card";
import { Button } from "@/components/ui/button";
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

type Mode = "admin" | "landlord";
type State = {
  tab?: string | undefined;
  page?: number | undefined;
  propertiesPage?: number | undefined;
  enquiriesPage?: number | undefined;
  usersPage?: number | undefined;
  status?: string | undefined;
};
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
    mutationFn: async (a: {
      kind: "moderate" | "delete" | "enquiry";
      id: string;
      status?: string;
    }) => {
      if (a.kind === "delete") return remove({ data: { id: a.id } });
      if (a.kind === "moderate")
        return moderate({
          data: { id: a.id, status: a.status as "approved" | "rejected" | "inactive" },
        });
      return enquiry({
        data: { id: a.id, status: a.status as "reviewing" | "responded" | "closed" },
      });
    },
    onSuccess: async () => {
      toast.success("Changes saved.");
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
  const [amenities, setAmenities] = useState(property?.amenities.join(", ") ?? "");
  const [files, setFiles] = useState<File[]>([]);
  const [removed, setRemoved] = useState<string[]>([]);
  const save = useServerFn(actions.saveManagedProperty);
  const attach = useServerFn(actions.attachPropertyPhoto);
  const removePhoto = useServerFn(actions.removePropertyPhoto);
  const { user } = useAuth();
  const [savedId, setSavedId] = useState(property?.id);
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
          amenities: amenities
            .split(",")
            .map((a) => a.trim())
            .filter(Boolean),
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
        className="grid gap-5 sm:grid-cols-2"
      >
        {[
          { label: "Property name", value: title, set: setTitle },
          { label: "City", value: city, set: setCity },
          { label: "Neighbourhood / location", value: area, set: setArea },
          { label: "Monthly rent (KSh)", value: rent, set: setRent, number: true },
          { label: "Deposit (KSh)", value: deposit, set: setDeposit, number: true },
        ].map((field) => (
          <div key={field.label}>
            <Label htmlFor={field.label}>{field.label}</Label>
            <Input
              id={field.label}
              required
              value={field.value}
              onChange={(e) => field.set(e.target.value)}
              type={field.number ? "number" : "text"}
              min={field.label.startsWith("Monthly") ? 1 : 0}
              maxLength={160}
              className="mt-2 rounded-2xl"
            />
          </div>
        ))}
        <Choice
          label="Accommodation type"
          value={type}
          options={["Studio", "Bedsitter", "One-bedroom", "Private room", "Shared room"]}
          onChange={setType}
        />
        <Choice
          label="Availability"
          value={availability}
          options={["available", "limited", "unavailable"]}
          onChange={setAvailability}
        />
        <div>
          <Label>Plot</Label>
          <Select value={plot} onValueChange={setPlot}>
            <SelectTrigger aria-label="Plot" className="mt-2 w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">No plot assigned</SelectItem>
              {plots.map((p) => (
                <SelectItem key={p.id} value={p.id}>
                  {p.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="sm:col-span-2">
          <Label htmlFor="property-description">Description</Label>
          <Textarea
            id="property-description"
            required
            minLength={10}
            maxLength={5000}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="mt-2"
          />
        </div>
        <div className="sm:col-span-2">
          <Label htmlFor="property-amenities">Amenities (comma separated)</Label>
          <Input
            id="property-amenities"
            value={amenities}
            onChange={(e) => setAmenities(e.target.value)}
            className="mt-2"
          />
        </div>
        {!!property?.property_images?.length && (
          <div className="grid gap-4 sm:col-span-2 sm:grid-cols-3">
            {property.property_images.map((image) => (
              <div key={image.id}>
                <img
                  src={image.image_url}
                  alt={image.alt_text || title}
                  width={400}
                  height={300}
                  loading="lazy"
                  className="aspect-[4/3] w-full rounded-2xl object-cover"
                />
                <Button
                  type="button"
                  variant="outline"
                  className="mt-2"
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
        <div className="sm:col-span-2">
          <Label htmlFor="property-photos">Genuine property photographs</Label>
          <Input
            id="property-photos"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            onChange={(e) => setFiles(Array.from(e.target.files ?? []))}
            className="mt-2"
          />
          <p className="mt-2 text-xs text-muted-foreground">
            Up to 12 photographs, 10 MB each. Replace photos by removing old ones and selecting new
            ones.
          </p>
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
