import { useCallback, useEffect, useRef, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { z } from "zod";
import { useServerFn } from "@tanstack/react-start";

import { supabase } from "@/integrations/supabase/client";
import { normalizePhone } from "@/lib/format";
import { getAccountLanding } from "@/lib/account-landing";
import { useAuth } from "@/lib/auth-context";
import { getMyRoles, requestLandlordAccess } from "@/lib/management.functions";
import { SocialSignIn } from "@/components/auth/social-sign-in";
import { AuthLayout } from "@/components/auth/auth-layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/login")({
  validateSearch: z.object({ oauth: z.literal("1").optional() }),
  head: () => ({
    meta: [
      { title: "Sign in — NESTLY" },
      {
        name: "description",
        content: "Sign in to your NESTLY student account with email or verified phone.",
      },
      { property: "og:title", content: "Sign in — NESTLY" },
      {
        property: "og:description",
        content: "Sign in to your NESTLY student account with email or verified phone.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: LoginPage,
});

function LoginPage() {
  const navigate = useNavigate();
  const search = Route.useSearch();
  const { user, loading } = useAuth();
  const getRoles = useServerFn(getMyRoles);
  const requestAccess = useServerFn(requestLandlordAccess);
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const oauthHandled = useRef(false);

  const routeSignedInAccount = useCallback(
    async (accountType: unknown) => {
      const roles = accountType === "landlord" ? await getRoles() : [];
      const landing = getAccountLanding(accountType, roles);
      if (landing.requestLandlordAccess) await requestAccess();
      await navigate({ to: landing.destination });
    },
    [getRoles, navigate, requestAccess],
  );

  useEffect(() => {
    if (search.oauth !== "1" || !user || loading || oauthHandled.current) return;
    oauthHandled.current = true;
    setPending(true);
    void routeSignedInAccount(user.user_metadata["account_type"])
      .catch((e: unknown) => setError(e instanceof Error ? e.message : "Could not open your account."))
      .finally(() => setPending(false));
  }, [loading, routeSignedInAccount, search.oauth, user]);

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setPending(true);
    const credentials = identifier.includes("@")
      ? { email: identifier.trim(), password }
      : { phone: normalizePhone(identifier), password };
    const { data, error: signInError } = await supabase.auth.signInWithPassword(credentials);
    if (signInError) {
      setPending(false);
      setError(signInError.message);
      return;
    }
    if (!data.user) {
      setPending(false);
      setError("Your account could not be loaded. Please try again.");
      return;
    }
    try {
      await routeSignedInAccount(data.user.user_metadata["account_type"]);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not open your account.");
    } finally {
      setPending(false);
    }
  };

  return (
    <AuthLayout
      title="Welcome back"
      description="Sign in to continue to your NESTLY tenant or landlord account."
    >
      <SocialSignIn
        redirectPath="/login?oauth=1"
        onComplete={async () => {
          const { data, error: userError } = await supabase.auth.getUser();
          if (userError || !data.user)
            throw userError ?? new Error("Your account could not be loaded. Please try again.");
          await routeSignedInAccount(data.user.user_metadata["account_type"]);
        }}
      />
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
