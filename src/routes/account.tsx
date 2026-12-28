import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, KeyRound, UserRoundPlus } from "lucide-react";

import { DashboardLinks } from "@/components/management/dashboard-links";
import { useManagementRoles } from "@/hooks/use-management-roles";
import { useAuth } from "@/lib/auth-context";
import { InfoCard, InfoPage } from "@/components/layout/info-page";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/account")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Account — NESTLY" },
      {
        name: "description",
        content: "Sign in to your NESTLY account or create an account to get started.",
      },
    ],
  }),
  component: AccountPage,
});

function AccountPage() {
  const { loading, user } = useAuth();
  const { data: roles = [] } = useManagementRoles();

  return (
    <InfoPage
      eyebrow="your NESTLY account"
      title="Continue your accommodation journey."
      description="Access your existing NESTLY account or create one to save homes and contact landlords."
    >
      {loading ? (
        <p role="status" className="text-sm text-muted-foreground">
          Checking your account…
        </p>
      ) : user ? (
        <InfoCard title="You are signed in">
          <p>Continue to your account dashboard.</p>
          <DashboardLinks />
          <Button asChild className="mt-5 rounded-full">
            <Link
              to={
                roles.includes("landlord") && !roles.includes("admin")
                  ? "/landlord-dashboard"
                  : "/dashboard"
              }
            >
              Go to dashboard <ArrowRight />
            </Link>
          </Button>
        </InfoCard>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          <InfoCard title="Already have an account?">
            <KeyRound className="mb-3 size-6 text-primary" />
            <p>Sign in using the existing NESTLY authentication system.</p>
            <Button asChild className="mt-5 rounded-full">
              <Link to="/login">
                Log In <ArrowRight />
              </Link>
            </Button>
          </InfoCard>
          <InfoCard title="New to NESTLY?">
            <UserRoundPlus className="mb-3 size-6 text-primary" />
            <p>Create an account to start using NESTLY&apos;s student accommodation features.</p>
            <Button asChild className="mt-5 rounded-full">
              <Link to="/register">
                Create Account <ArrowRight />
              </Link>
            </Button>
          </InfoCard>
        </div>
      )}
    </InfoPage>
  );
}
