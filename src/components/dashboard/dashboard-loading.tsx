import { LoaderCircle } from "lucide-react";

export function DashboardLoading() {
  return (
    <div className="flex min-h-64 items-center justify-center rounded-3xl border border-border bg-card">
      <LoaderCircle className="size-7 animate-spin text-primary" />
      <span className="sr-only">Loading your dashboard</span>
    </div>
  );
}

export function DashboardError({
  message = "We could not load your account data. Please try again.",
}: {
  message?: string;
}) {
  return (
    <div className="rounded-3xl border border-destructive/40 bg-destructive/10 p-6 text-sm text-foreground">
      {message}
    </div>
  );
}
