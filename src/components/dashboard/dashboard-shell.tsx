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

import { DashboardLinks } from "@/components/management/dashboard-links";
import { SignOutButton } from "@/components/auth/sign-out-button";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { cn } from "@/lib/utils";

const items = [
  { to: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { to: "/browse", label: "Find homes", icon: Search },
  { to: "/saved", label: "Saved homes", icon: Heart },
  { to: "/enquiries", label: "Enquiries", icon: MessageCircle },
  { to: "/recently-viewed", label: "Recently viewed", icon: History },
  { to: "/notifications", label: "Notifications", icon: Bell },
  { to: "/settings", label: "Profile & settings", icon: Settings },
] as const;

export function DashboardShell({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <main className="mx-auto max-w-7xl px-5 py-10 sm:px-8 lg:px-10">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-primary">
              Tenant dashboard
            </p>
            <h1 className="mt-3 text-4xl font-extrabold tracking-[-0.05em] sm:text-5xl">{title}</h1>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">{description}</p>
          </div>
        </div>
        <div className="mt-5">
          <DashboardLinks />
        </div>
        <nav
          className="mt-8 flex gap-2 overflow-x-auto border-b border-border pb-3"
          aria-label="Tenant dashboard"
        >
          {items.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.to}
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
        <div className="py-8">{children}</div>
        <div className="mt-10 flex justify-end border-t border-border pt-6">
          <SignOutButton />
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
