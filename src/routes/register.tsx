import { useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { z } from "zod";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import { requestLandlordAccess } from "@/lib/management.functions";
import { normalizePhone } from "@/lib/format";
import { AuthLayout } from "@/components/auth/auth-layout";
import { GoogleSignInButton } from "@/components/auth/google-sign-in-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const registerSchema = z
  .object({
    fullName: z.string().trim().min(2, "Enter your full name.").max(100),
    email: z.string().trim().email("Enter a valid email address."),
    phone: z.string().trim().min(7, "Enter a valid phone number.").max(30),
    accountType: z.enum(["tenant", "landlord"]),
    password: z.string().min(8, "Use at least 8 characters."),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export const Route = createFileRoute("/register")({
  validateSearch: z.object({ accountType: z.enum(["tenant", "landlord"]).optional() }),
  head: () => ({
    meta: [
      { title: "Create your tenant or landlord account — NESTLY" },
      { name: "description", content: "Create a privacy-first NESTLY tenant or landlord account." },
      { property: "og:title", content: "Create your tenant or landlord account — NESTLY" },
      {
        property: "og:description",
        content: "Create a privacy-first NESTLY tenant or landlord account.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: RegisterPage,
});

function RegisterPage() {
  const { accountType: preferredAccountType } = Route.useSearch();
  const navigate = useNavigate();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [accountType, setAccountType] = useState<"tenant" | "landlord" | null>(
    preferredAccountType ?? null,
  );
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const signUpWithGoogle = async () => {
    if (!accountType) {
      setError("Choose Tenant or Landlord before continuing with Google.");
      return;
    }
    setError("");
    setPending(true);
    const callback = new URL("/login", window.location.origin);
    callback.searchParams.set("oauth", "google");
    callback.searchParams.set("accountType", accountType);
    const { error: oauthError } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: callback.toString() },
    });
    if (oauthError) {
      setPending(false);
      setError(oauthError.message);
    }
  };

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    const parsed = registerSchema.safeParse({
      fullName,
      email,
      phone,
      accountType: accountType ?? undefined,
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
          phone: normalizePhone(parsed.data.phone),
          account_type: parsed.data.accountType,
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
      if (parsed.data.accountType === "landlord") {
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
      void navigate({
        to: parsed.data.accountType === "landlord" ? "/landlord/dashboard" : "/dashboard",
      });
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
            {accountType === "landlord" &&
              " Your landlord account choice is saved; sign in after confirming to submit your access request for review."}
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
      description="Choose how you’ll use NESTLY. Your account choice is saved with your account."
    >
      <form onSubmit={submit} className="grid gap-4">
        <fieldset className="grid gap-3">
          <legend className="text-sm font-bold">
            Are you creating an account as a Tenant or as a Landlord?
          </legend>
          <div className="grid grid-cols-2 gap-3">
            {(["tenant", "landlord"] as const).map((type) => (
              <label
                key={type}
                className={`flex cursor-pointer items-center gap-3 rounded-2xl border p-4 text-sm font-bold capitalize transition-colors ${
                  accountType === type
                    ? "border-primary bg-primary/10 text-foreground"
                    : "border-border bg-surface text-muted-foreground"
                }`}
              >
                <input
                  type="radio"
                  name="account-type"
                  value={type}
                  checked={accountType === type}
                  onChange={() => setAccountType(type)}
                  className="accent-primary"
                />
                {type}
              </label>
            ))}
          </div>
          {accountType === "landlord" && (
            <p className="text-xs leading-5 text-muted-foreground">
              Landlord access is reviewed by NESTLY. Your request will be saved for approval after
              you confirm your email and sign in.
            </p>
          )}
        </fieldset>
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
          <Label htmlFor="register-phone">Phone number</Label>
          <Input
            id="register-phone"
            required
            type="tel"
            autoComplete="tel"
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
            className="mt-2 h-12 rounded-2xl bg-surface"
            placeholder="+254 7..."
          />
          <p className="mt-2 text-xs text-muted-foreground">
            Add a number you can use for account verification.
          </p>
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
        <Button type="submit" disabled={pending || !accountType} className="mt-2 h-12 rounded-full">
          {pending ? "Creating account..." : "Create account"}
          <ArrowRight />
        </Button>
        <GoogleSignInButton onClick={signUpWithGoogle} disabled={pending} />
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
