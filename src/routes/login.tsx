import { useCallback, useEffect, useRef, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { z } from "zod";
import { useServerFn } from "@tanstack/react-start";

import { supabase } from "@/integrations/supabase/client";
import { normalizePhone } from "@/lib/format";
import { getRoleLanding } from "@/lib/account-landing";
import { useAuth } from "@/lib/auth-context";
import { getMyRoles } from "@/lib/management.functions";
import { SocialSignIn } from "@/components/auth/social-sign-in";
import { AuthLayout } from "@/components/auth/auth-layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/login")({
  validateSearch: z.object({
    oauth: z.literal(1).optional(),
    accountType: z.enum(["tenant", "landlord"]).optional(),
  }),
  head: () => ({
    meta: [
      { title: "Sign in — NESTLY" },
      {
        name: "description",
        content: "Sign in to your NESTLY tenant or landlord account.",
      },
      { property: "og:title", content: "Sign in — NESTLY" },
      {
        property: "og:description",
        content: "Sign in to your NESTLY tenant or landlord account.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: LoginPage,
});

function LoginPage() {
  const navigate = useNavigate();
  const { user, loading } = useAuth();
  const getRoles = useServerFn(getMyRoles);
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const routed = useRef(false);

  // The account decides the dashboard: sign-in never asks for, or changes, the account type.
  const openAccount = useCallback(async () => {
    if (routed.current) return;
    routed.current = true;
    try {
      const roles = await getRoles();
      await navigate({ to: getRoleLanding(roles), replace: true });
    } catch (e) {
      routed.current = false;
      setError(e instanceof Error ? e.message : "Could not open your account.");
    }
  }, [getRoles, navigate]);

  useEffect(() => {
    if (!loading && user) void openAccount();
  }, [loading, openAccount, user]);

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
    await openAccount();
    setPending(false);
  };

  return (
    <AuthLayout title="Welcome back" description="Sign in to continue to your NESTLY account.">
      <SocialSignIn redirectPath="/login?oauth=1" onComplete={openAccount} />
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
