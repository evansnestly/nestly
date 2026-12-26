import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import {
  Bell,
  Heart,
  History,
  LayoutDashboard,
  MessageCircle,
  Search,
  Settings,
} from "lucide-react";

import { SiteFooter } from "@/components/layout/site-footer";
import { DashboardSignOutButton, SiteHeader } from "@/components/layout/site-header";
import { cn } from "@/lib/utils";
import { useSectionNavigation } from "@/hooks/use-section-navigation";

const items = [
  { id: "overview", to: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { id: "find-homes", to: "/browse", label: "Find homes", icon: Search },
  { id: "saved-homes", to: "/saved", label: "Saved homes", icon: Heart },
  { id: "enquiries", to: "/enquiries", label: "Enquiries", icon: MessageCircle },
  { id: "recently-viewed", to: "/recently-viewed", label: "Recently viewed", icon: History },
  { id: "notifications", to: "/notifications", label: "Notifications", icon: Bell },
  { id: "profile-settings", to: "/settings", label: "Profile & settings", icon: Settings },
] as const;

export function DashboardShell({
  title,
  description,
  children,
  continuous = false,
}: {
  title: string;
  description: string;
  children: ReactNode;
  continuous?: boolean;
}) {
  const { activeSection, scrollToSection } = useSectionNavigation(
    items.map((item) => item.id),
    "dashboard-sections",
    continuous,
  );
  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <main className="mx-auto max-w-7xl px-5 py-10 sm:px-8 lg:px-10">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-primary">
              Tenant dashboard
            </p>
            <h1 className="mt-3 text-4xl font-extrabold tracking-[-0.05em] sm:text-5xl">{title}</h1>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">{description}</p>
          </div>
          <DashboardSignOutButton />
        </div>
        <nav
          className={cn(
            "flex gap-2 overflow-x-auto border-b border-border pb-3",
            continuous
              ? "sticky top-0 z-30 -mx-5 bg-background/95 px-5 pt-3 backdrop-blur-md sm:-mx-8 sm:px-8 lg:-mx-10 lg:px-10"
              : "mt-8",
          )}
          aria-label="Tenant dashboard"
        >
          {items.map((item) => {
            const Icon = item.icon;
            if (continuous) {
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-current={activeSection === item.id ? "location" : undefined}
                  onClick={() => scrollToSection(item.id)}
                  className={cn(
                    "inline-flex shrink-0 items-center gap-2 rounded-full px-4 py-2.5 text-sm font-bold transition-colors",
                    activeSection === item.id
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:bg-secondary hover:text-foreground",
                  )}
                >
                  <Icon className="size-4" />
                  {item.label}
                </button>
              );
            }
            return (
              <Link
                key={item.id}
                to={item.to}
                activeOptions={{ exact: true }}
                activeProps={{ className: "bg-primary text-primary-foreground" }}
                inactiveProps={{
                  className: "text-muted-foreground hover:text-foreground hover:bg-secondary",
                }}
                className="inline-flex shrink-0 items-center gap-2 rounded-full px-4 py-2.5 text-sm font-bold transition-colors"
              >
                <Icon className="size-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div id="dashboard-sections" className="py-8">
          {children}
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}

export function DashboardSection({
  title,
  action,
  children,
  className,
}: {
  title: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("rounded-3xl border border-border bg-card p-5 sm:p-6", className)}>
      <div className="mb-5 flex items-center justify-between gap-3">
        <h2 className="text-lg font-extrabold tracking-tight">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}
