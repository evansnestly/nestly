import { LoaderCircle } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";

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
  const queryClient = useQueryClient();
  return (
    <div className="rounded-3xl border border-destructive/40 bg-destructive/10 p-6 text-sm text-foreground">
      <p role="alert">{message}</p>
      <Button
        variant="outline"
        className="mt-4 rounded-full"
        onClick={() => void queryClient.refetchQueries({ queryKey: ["student-dashboard"] })}
      >
        Try again
      </Button>
    </div>
  );
}
