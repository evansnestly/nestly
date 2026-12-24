import { useState } from "react";
import { createFileRoute, redirect } from "@tanstack/react-router";
import {
  Building2,
  ClipboardList,
  Home,
  LockKeyhole,
  MessageSquare,
  Settings,
  UserRound,
} from "lucide-react";

import { DashboardSection } from "@/components/dashboard/dashboard-shell";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/landlord-dashboard")({
  ssr: false,
  beforeLoad: async () => {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) throw redirect({ to: "/login" });
  },
  component: LandlordDashboardPage,
});

const sections = [
  { id: "overview", label: "Overview", icon: Building2 },
  { id: "add-property", label: "Add Property", icon: Home },
  { id: "my-properties", label: "My Properties", icon: ClipboardList },
  { id: "enquiries", label: "Enquiries", icon: MessageSquare },
  { id: "profile", label: "Profile", icon: UserRound },
  { id: "settings", label: "Settings", icon: Settings },
] as const;

type DashboardSectionId = (typeof sections)[number]["id"];

function LandlordDashboardPage() {
  const [activeSection, setActiveSection] = useState<DashboardSectionId>("overview");

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <main className="mx-auto max-w-7xl px-5 py-10 sm:px-8 lg:px-10">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-primary">
              Property management
            </p>
            <h1 className="mt-3 text-4xl font-extrabold tracking-[-0.05em] sm:text-5xl">
              Landlord dashboard
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">
              Manage your accommodation listings and respond to student enquiries.
            </p>
          </div>
          <span className="inline-flex w-fit items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-4 py-2 text-xs font-bold text-primary">
            <LockKeyhole className="size-4" />
            Backend setup required
          </span>
        </div>

        <nav
          className="mt-8 flex gap-2 overflow-x-auto border-b border-border pb-3"
          aria-label="Landlord dashboard"
        >
          {sections.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveSection(id)}
              aria-current={activeSection === id ? "page" : undefined}
              className={cn(
                "inline-flex shrink-0 items-center gap-2 rounded-full px-4 py-2.5 text-sm font-bold transition-colors",
                activeSection === id
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-secondary hover:text-foreground",
              )}
            >
              <Icon className="size-4" />
              {label}
            </button>
          ))}
        </nav>

        <div className="py-8">
          <BackendNotice />
          <DashboardPanel section={activeSection} />
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}

function BackendNotice() {
  return (
    <div role="status" className="mb-6 rounded-3xl border border-border bg-secondary/60 p-5 sm:p-6">
      <div className="flex items-start gap-3">
        <LockKeyhole className="mt-0.5 size-5 shrink-0 text-primary" />
        <div>
          <h2 className="font-extrabold">Landlord features are not connected yet</h2>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            Listing ownership, landlord permissions, approval status and private media storage need
            to be configured in the NESTLY backend before this dashboard can read or change property
            data. No property actions are enabled in this preview.
          </p>
        </div>
      </div>
    </div>
  );
}

function DashboardPanel({ section }: { section: DashboardSectionId }) {
  switch (section) {
    case "overview":
      return (
        <DashboardSection title="Overview">
          <p className="text-sm leading-6 text-muted-foreground">
            Property statistics will appear here once landlord-owned listings and their approval
            statuses are available from the backend. No listing totals are shown until they can be
            read from actual database records.
          </p>
          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {["Total properties", "Approved", "Pending", "Rejected", "Available"].map((label) => (
              <div key={label} className="rounded-2xl border border-border bg-background p-4">
                <p className="text-sm font-bold text-muted-foreground">{label}</p>
                <p className="mt-3 text-sm text-muted-foreground">Unavailable</p>
              </div>
            ))}
          </div>
        </DashboardSection>
      );
    case "add-property":
      return (
        <DashboardSection title="Add Property">
          <UnavailablePanel>
            Property submission and media uploads will be enabled after owner-scoped database access
            and private property storage are configured.
          </UnavailablePanel>
        </DashboardSection>
      );
    case "my-properties":
      return (
        <DashboardSection title="My Properties">
          <UnavailablePanel>
            Your property listings and approval statuses cannot be loaded until listings can be
            securely associated with your landlord account.
          </UnavailablePanel>
        </DashboardSection>
      );
    case "enquiries":
      return (
        <DashboardSection title="Enquiries">
          <UnavailablePanel>
            Landlord enquiry access is unavailable until the backend can securely link enquiries to
            the owner of each property.
          </UnavailablePanel>
        </DashboardSection>
      );
    case "profile":
      return (
        <DashboardSection title="Profile">
          <UnavailablePanel>
            Landlord profile details are not available because the current account schema does not
            distinguish landlord accounts from student accounts.
          </UnavailablePanel>
        </DashboardSection>
      );
    case "settings":
      return (
        <DashboardSection title="Settings">
          <UnavailablePanel>
            Landlord account settings will be available when landlord account roles and permissions
            are configured.
          </UnavailablePanel>
        </DashboardSection>
      );
  }
}

function UnavailablePanel({ children }: { children: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-border bg-background p-6">
      <p className="max-w-2xl text-sm leading-6 text-muted-foreground">{children}</p>
      <span className="mt-4 inline-flex items-center gap-2 rounded-full bg-secondary px-3 py-1.5 text-xs font-bold text-muted-foreground">
        <LockKeyhole className="size-3.5" />
        Unavailable until backend setup
      </span>
    </div>
  );
}
