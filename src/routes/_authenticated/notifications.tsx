import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Bell, Check } from "lucide-react";
import { toast } from "sonner";

import { useStudentDashboard } from "@/hooks/use-student-dashboard";
import { markNotificationRead } from "@/lib/student.functions";
import { formatDateTime } from "@/lib/format";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { DashboardError, DashboardLoading } from "@/components/dashboard/dashboard-loading";
import { Button } from "@/components/ui/button";

import { requireTenantArea } from "@/lib/tenant-area";
export const Route = createFileRoute("/_authenticated/notifications")({
  beforeLoad: requireTenantArea,
  head: () => ({
    meta: [
      { title: "Notifications — NESTLY" },
      { name: "description", content: "Your private account and property enquiry updates." },
      { property: "og:title", content: "Notifications — NESTLY" },
      { property: "og:description", content: "Your private account and property enquiry updates." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: NotificationsPage,
});

function NotificationsPage() {
  return (
    <DashboardShell
      title="Notifications"
      description="Real updates from your account and property enquiries, private to you."
    >
      <NotificationsContent />
    </DashboardShell>
  );
}

function NotificationsContent() {
  const { data, isLoading, error } = useStudentDashboard();
  const queryClient = useQueryClient();
  const markRead = useServerFn(markNotificationRead);
  const mutation = useMutation({
    mutationFn: (id: string) => markRead({ data: { id } }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["student-dashboard"] });
    },
    onError: () => toast.error("This update could not be marked as read."),
  });

  if (isLoading) return <DashboardLoading />;
  if (error || !data) return <DashboardError />;
  if (!data.notifications.length) {
    return (
      <div className="rounded-3xl border border-border bg-card px-6 py-16 text-center">
        <Bell className="mx-auto size-8 text-primary" />
        <h2 className="mt-4 text-xl font-extrabold">No updates yet</h2>
        <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted-foreground">
          Account and enquiry updates will appear here when something real happens.
        </p>
      </div>
    );
  }

  return (
    <div className="grid gap-4">
      {data.notifications.map((notification) => (
        <article
          key={notification.id}
          className={`rounded-3xl border p-5 sm:p-6 ${notification.read_at ? "border-border bg-card" : "border-primary/40 bg-primary/5"}`}
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                {!notification.read_at && (
                  <span className="size-2 rounded-full bg-primary" aria-label="Unread" />
                )}
                <h2 className="font-extrabold">{notification.title}</h2>
              </div>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">{notification.message}</p>
              <p className="mt-3 text-xs text-muted-foreground">
                {formatDateTime(notification.created_at)}
              </p>
            </div>
            {!notification.read_at && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="w-fit shrink-0 rounded-full"
                disabled={mutation.isPending}
                onClick={() => mutation.mutate(notification.id)}
              >
                <Check /> Mark as read
              </Button>
            )}
          </div>
        </article>
      ))}
    </div>
  );
}
