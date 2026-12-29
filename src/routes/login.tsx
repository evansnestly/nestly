import { useCallback, useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";

import type { User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { getMyRoles, requestLandlordAccess } from "@/lib/management.functions";
import { dashboardForAccount } from "@/lib/management-rules";
import { normalizePhone } from "@/lib/format";
import { AuthLayout } from "@/components/auth/auth-layout";
import { GoogleSignInButton } from "@/components/auth/google-sign-in-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/login")({
  validateSearch: z.object({
    redirectTo: z.string().optional(),
    oauth: z.literal("google").optional(),
    accountType: z.enum(["tenant", "landlord"]).optional(),
  }),
  head: () => ({
    meta: [
      { title: "Sign in — NESTLY" },
      {
        name: "description",
        content: "Sign in to your NESTLY tenant or landlord account with email or verified phone.",
      },
      { property: "og:title", content: "Sign in — NESTLY" },
      {
        property: "og:description",
        content: "Sign in to your NESTLY tenant or landlord account with email or verified phone.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: LoginPage,
});

function LoginPage() {
  const { redirectTo, oauth, accountType } = Route.useSearch();
  const navigate = useNavigate();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  const completeSignIn = useCallback(
    async (user: User, accountTypeOverride?: "tenant" | "landlord") => {
      setError("");
      const effectiveAccountType = accountTypeOverride ?? user.user_metadata["account_type"];
      if (accountTypeOverride && user.user_metadata["account_type"] !== accountTypeOverride) {
        const { error: updateError } = await supabase.auth.updateUser({
          data: { account_type: accountTypeOverride },
        });
        if (updateError) {
          setError(updateError.message);
          setPending(false);
          return;
        }
      }

      let roles: string[];
      try {
        roles = await getMyRoles();
      } catch (roleError) {
        const refresh = await supabase.auth
          .refreshSession()
          .catch(() => ({ data: { session: null }, error: null }));
        if (refresh.data.session) {
          try {
            roles = await getMyRoles();
          } catch {
            await supabase.auth.signOut({ scope: "local" }).catch(() => undefined);
            setPending(false);
            setError("Your saved session could not be validated. Please sign in again.");
            return;
          }
        } else {
          await supabase.auth.signOut({ scope: "local" }).catch(() => undefined);
          setPending(false);
          setError(
            roleError instanceof Error &&
              (roleError.message.includes("Invalid token") ||
                roleError.message.includes("Unauthorized"))
              ? "Your saved session was invalid. Please sign in again."
              : "Your account type could not be verified. Please sign in again.",
          );
          return;
        }
      }

      if (
        effectiveAccountType === "landlord" &&
        !roles.includes("landlord") &&
        !roles.includes("admin")
      ) {
        try {
          await requestLandlordAccess();
        } catch (requestError) {
          toast.error(
            requestError instanceof Error
              ? requestError.message
              : "Your landlord access request could not be saved.",
          );
        }
      }

      const requestedAdminRoute = ["/admin", "/admin/dashboard"].includes(
        redirectTo?.split(/[?#]/)[0] ?? "",
      );
      const destination = dashboardForAccount(roles, effectiveAccountType);
      if (requestedAdminRoute && !roles.includes("admin")) {
        if (destination === "/landlord/dashboard") {
          void navigate({ to: destination, search: { accessDenied: true } });
        } else {
          void navigate({ to: "/dashboard", search: { accessDenied: true } });
        }
        setPending(false);
        return;
      }
      setPending(false);
      void navigate({ to: destination });
    },
    [navigate, redirectTo],
  );

  useEffect(() => {
    if (oauth !== "google") return;
    let active = true;
    setPending(true);
    void (async () => {
      const { data, error: sessionError } = await supabase.auth.getSession();
      if (!active) return;
      if (sessionError || !data.session) {
        setPending(false);
        setError(
          sessionError?.message ?? "Google sign-in could not be completed. Please try again.",
        );
        return;
      }
      await completeSignIn(data.session.user, accountType);
    })();
    return () => {
      active = false;
    };
  }, [oauth, accountType, completeSignIn]);

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setPending(true);
    await supabase.auth.signOut({ scope: "local" }).catch(() => undefined);
    const credentials = identifier.includes("@")
      ? { email: identifier.trim(), password }
      : { phone: normalizePhone(identifier), password };
    const { data, error: signInError } = await supabase.auth.signInWithPassword(credentials);
    if (signInError) {
      setPending(false);
      setError(signInError.message);
      return;
    }
    if (data.user) await completeSignIn(data.user);
    else {
      setPending(false);
      setError("Your account could not be verified. Please sign in again.");
    }
  };

  const signInWithGoogle = async () => {
    setError("");
    setPending(true);
    const callback = new URL("/login", window.location.origin);
    callback.searchParams.set("oauth", "google");
    const { error: oauthError } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: callback.toString() },
    });
    if (oauthError) {
      setPending(false);
      setError(oauthError.message);
    }
  };

  return (
    <AuthLayout
      title="Welcome back"
      description="Your saved homes and private enquiries are waiting."
    >
      <form onSubmit={submit} className="grid gap-4">
        <div>
          <Label htmlFor="login-identifier">Email or phone number</Label>
          <Input
            id="login-identifier"
            required
            autoComplete="username"
            value={identifier}
            onChange={(event) => setIdentifier(event.target.value)}
            placeholder="Enter your email or phone number."
            className="mt-2 h-12 rounded-2xl bg-surface"
          />
        </div>
        <div>
          <div className="flex items-center justify-between">
            <Label htmlFor="login-password">Password</Label>
            <Link to="/forgot-password" className="text-xs font-bold text-primary">
              Forgot password?
            </Link>
          </div>
          <Input
            id="login-password"
            required
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="mt-2 h-12 rounded-2xl bg-surface"
          />
        </div>
        {error && (
          <p
            role="alert"
            className="rounded-2xl bg-destructive/10 px-4 py-3 text-sm text-destructive"
          >
            {error}
          </p>
        )}
        <Button type="submit" disabled={pending} className="mt-2 h-12 rounded-full">
          {pending ? "Signing in..." : "Sign in"}
          <ArrowRight />
        </Button>
        <GoogleSignInButton onClick={signInWithGoogle} disabled={pending} />
        <div className="flex flex-wrap justify-center gap-x-4 gap-y-2 text-sm text-muted-foreground">
          <Link to="/forgot-email" className="hover:text-primary">
            Forgot email?
          </Link>
          <Link to="/register" className="font-bold text-primary">
            Create account
          </Link>
        </div>
      </form>
    </AuthLayout>
  );
}
