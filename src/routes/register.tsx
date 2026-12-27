import { useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { z } from "zod";

import { supabase } from "@/integrations/supabase/client";
import { normalizePhone } from "@/lib/format";
import { SocialSignIn } from "@/components/auth/social-sign-in";
import { AuthLayout } from "@/components/auth/auth-layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const registerSchema = z
  .object({
    fullName: z.string().trim().min(2, "Enter your full name.").max(100),
    email: z.string().trim().email("Enter a valid email address."),
    phone: z.string().trim().max(30).optional(),
    password: z.string().min(8, "Use at least 8 characters."),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export const Route = createFileRoute("/register")({
  head: () => ({
    meta: [
      { title: "Create your student account — NESTLY" },
      { name: "description", content: "Create a privacy-first NESTLY student account." },
      { property: "og:title", content: "Create your student account — NESTLY" },
      { property: "og:description", content: "Create a privacy-first NESTLY student account." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: RegisterPage,
});

function RegisterPage() {
  const navigate = useNavigate();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    const parsed = registerSchema.safeParse({
      fullName,
      email,
      phone: phone || undefined,
      password,
      confirmPassword,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Check your details.");
      return;
    }
    setPending(true);
    const { data, error: signUpError } = await supabase.auth.signUp({
      email: parsed.data.email,
      password: parsed.data.password,
      options: {
        data: {
          full_name: parsed.data.fullName,
          phone: parsed.data.phone ? normalizePhone(parsed.data.phone) : null,
        },
        emailRedirectTo: window.location.origin,
      },
    });
    setPending(false);
    if (signUpError) {
      setError(signUpError.message);
      return;
    }
    if (data.session) {
      void navigate({ to: "/dashboard" });
      return;
    }
    setSubmitted(true);
  };

  if (submitted)
    return (
      <AuthLayout title="Check your inbox" description="Your NESTLY account is almost ready.">
        <div className="rounded-3xl border border-primary/30 bg-primary/10 p-6 text-center">
          <CheckCircle2 className="mx-auto size-10 text-primary" />
          <h2 className="mt-4 text-xl font-extrabold">Confirm your email</h2>
          <p className="mt-3 text-sm leading-6 text-muted-foreground">
            We sent a confirmation link to <strong className="text-foreground">{email}</strong>.
            Click it before signing in.
          </p>
          <Button asChild variant="outline" className="mt-6 rounded-full">
            <Link to="/login">
              Go to sign in <ArrowRight />
            </Link>
          </Button>
        </div>
      </AuthLayout>
    );

  return (
    <AuthLayout
      title="Create your account"
      description="Save homes, send private enquiries and keep your search in one place. No university details needed."
    >
      <SocialSignIn />
      <form onSubmit={submit} className="grid gap-4">
        <div>
          <Label htmlFor="full-name">Full name</Label>
          <Input
            id="full-name"
            required
            autoComplete="name"
            value={fullName}
            onChange={(event) => setFullName(event.target.value)}
            className="mt-2 h-12 rounded-2xl bg-surface"
            placeholder="Your full name"
          />
        </div>
        <div>
          <Label htmlFor="register-email">Email address</Label>
          <Input
            id="register-email"
            required
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="mt-2 h-12 rounded-2xl bg-surface"
            placeholder="you@example.com"
          />
        </div>
        <div>
          <Label htmlFor="register-phone">
            Phone number <span className="font-normal text-muted-foreground">(optional)</span>
          </Label>
          <Input
            id="register-phone"
            type="tel"
            autoComplete="tel"
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
            className="mt-2 h-12 rounded-2xl bg-surface"
            placeholder="+254 7..."
          />
          <p className="mt-2 text-xs text-muted-foreground">You can add and verify this later.</p>
        </div>
        <div>
          <Label htmlFor="register-password">Password</Label>
          <Input
            id="register-password"
            required
            minLength={8}
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="mt-2 h-12 rounded-2xl bg-surface"
          />
        </div>
        <div>
          <Label htmlFor="confirm-password">Confirm password</Label>
          <Input
            id="confirm-password"
            required
            type="password"
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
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
          {pending ? "Creating account..." : "Create account"}
          <ArrowRight />
        </Button>
        <p className="text-center text-xs leading-5 text-muted-foreground">
          By creating an account, you agree to NESTLY’s{" "}
          <Link to="/privacy" className="text-primary underline">
            privacy notice
          </Link>
          .
        </p>
        <p className="text-center text-sm text-muted-foreground">
          Already have an account?{" "}
          <Link to="/login" className="font-bold text-primary">
            Sign in
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
}
