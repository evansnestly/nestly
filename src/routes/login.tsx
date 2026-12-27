import { useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";

import { supabase } from "@/integrations/supabase/client";
import { normalizePhone } from "@/lib/format";
import { SocialSignIn } from "@/components/auth/social-sign-in";
import { AuthLayout } from "@/components/auth/auth-layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/login")({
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
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setPending(true);
    const credentials = identifier.includes("@")
      ? { email: identifier.trim(), password }
      : { phone: normalizePhone(identifier), password };
    const { error: signInError } = await supabase.auth.signInWithPassword(credentials);
    setPending(false);
    if (signInError) {
      setError(signInError.message);
      return;
    }
    void navigate({ to: "/dashboard" });
  };

  return (
    <AuthLayout
      title="Welcome back"
      description="Your saved homes and private enquiries are waiting."
    >
      <SocialSignIn />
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
