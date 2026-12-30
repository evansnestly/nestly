import { useCallback, useEffect, useRef, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { z } from "zod";
import { useServerFn } from "@tanstack/react-start";

import { supabase } from "@/integrations/supabase/client";
import { normalizePhone } from "@/lib/format";
import { getAccountLanding, getRoleLanding, type AccountType } from "@/lib/account-landing";
import { useAuth } from "@/lib/auth-context";
import { registerLandlordAccount } from "@/lib/account.functions";
import { getMyRoles } from "@/lib/management.functions";
import { SocialSignIn } from "@/components/auth/social-sign-in";
import { AuthLayout } from "@/components/auth/auth-layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";

const registerSchema = z
  .object({
    fullName: z.string().trim().min(2, "Enter your full name.").max(100),
    email: z.string().trim().email("Enter a valid email address."),
    phone: z.string().trim().max(30).optional(),
    accountType: z.enum(["tenant", "landlord"]),
    password: z.string().min(8, "Use at least 8 characters."),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export const Route = createFileRoute("/register")({
  validateSearch: z.object({
    accountType: z.enum(["tenant", "landlord"]).optional(),
    complete: z.literal(1).optional(),
  }),
  head: () => ({
    meta: [
      { title: "Create your NESTLY account" },
      { name: "description", content: "Create a NESTLY tenant or landlord account." },
      { property: "og:title", content: "Create your NESTLY account" },
      { property: "og:description", content: "Create a NESTLY tenant or landlord account." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: RegisterPage,
});

function RegisterPage() {
  const navigate = useNavigate();
  const search = Route.useSearch();
  const { user, loading } = useAuth();
  const assignLandlord = useServerFn(registerLandlordAccount);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [accountType, setAccountType] = useState<AccountType>(search.accountType ?? "tenant");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const oauthHandled = useRef(false);
  const signupStarted = useRef(false);
  const getRoles = useServerFn(getMyRoles);

  // People who already have an account and are signed in go straight to their own dashboard.
  useEffect(() => {
    if (loading || !user || search.complete === 1 || signupStarted.current) return;
    signupStarted.current = true;
    void getRoles()
      .then((roles) => navigate({ to: getRoleLanding(roles), replace: true }))
      .catch(() => {
        signupStarted.current = false;
      });
  }, [getRoles, loading, navigate, search.complete, user]);

  const finishSignup = useCallback(
    async (chosenType: AccountType) => {
      if (chosenType === "landlord") await assignLandlord();
      await navigate({ to: getAccountLanding(chosenType) });
    },
    [assignLandlord, navigate],
  );

  useEffect(() => {
    if (search.complete !== 1 || !search.accountType || !user || loading || oauthHandled.current)
      return;
    oauthHandled.current = true;
    setPending(true);
    void finishSignup(search.accountType)
      .catch((e: unknown) => setError(e instanceof Error ? e.message : "Account setup failed."))
      .finally(() => setPending(false));
  }, [finishSignup, loading, search.accountType, user]);

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    const parsed = registerSchema.safeParse({
      fullName,
      email,
      phone: phone || undefined,
      accountType,
      password,
      confirmPassword,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Check your details.");
      return;
    }
    setPending(true);
    signupStarted.current = true;
    const { data, error: signUpError } = await supabase.auth.signUp({
      email: parsed.data.email,
      password: parsed.data.password,
      options: {
        data: {
          full_name: parsed.data.fullName,
          phone: parsed.data.phone ? normalizePhone(parsed.data.phone) : null,
          account_type: parsed.data.accountType,
        },
        emailRedirectTo: new URL(
          `/register?accountType=${parsed.data.accountType}&complete=1`,
          window.location.origin,
        ).toString(),
      },
    });
    if (signUpError) {
      signupStarted.current = false;
      setPending(false);
      setError(signUpError.message);
      return;
    }
    if (data.session) {
      try {
        await finishSignup(parsed.data.accountType);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Account setup failed.");
      } finally {
        setPending(false);
      }
      return;
    }
    setPending(false);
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
          {accountType === "landlord" && (
            <p className="mt-3 text-sm leading-6 text-muted-foreground">
              After confirming your email, you’ll continue to the landlord dashboard.
            </p>
          )}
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
      <div className="mb-5">
        <Label className="text-sm font-bold">I’m creating an account as</Label>
        <RadioGroup
          value={accountType}
          onValueChange={(value) => setAccountType(value as AccountType)}
          aria-label="I’m creating an account as"
          className="mt-2 grid grid-cols-2 gap-3"
          disabled={pending}
        >
          <label
            htmlFor="account-type-tenant"
            className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-4 transition-colors ${accountType === "tenant" ? "border-primary bg-primary/10" : "border-border bg-card hover:bg-secondary"}`}
          >
            <RadioGroupItem id="account-type-tenant" value="tenant" className="mt-1" />
            <span>
              <span className="block font-bold">Tenant</span>
              <span className="mt-1 block text-xs leading-5 text-muted-foreground">
                Find and manage a place to live.
              </span>
            </span>
          </label>
          <label
            htmlFor="account-type-landlord"
            className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-4 transition-colors ${accountType === "landlord" ? "border-primary bg-primary/10" : "border-border bg-card hover:bg-secondary"}`}
          >
            <RadioGroupItem id="account-type-landlord" value="landlord" className="mt-1" />
            <span>
              <span className="block font-bold">Landlord</span>
              <span className="mt-1 block text-xs leading-5 text-muted-foreground">
                Manage your listings and enquiries.
              </span>
            </span>
          </label>
        </RadioGroup>
      </div>
      <SocialSignIn
        redirectPath={`/register?accountType=${accountType}&complete=1`}
        onStart={() => {
          signupStarted.current = true;
        }}
        onComplete={() => finishSignup(accountType)}
      />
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
