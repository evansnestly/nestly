import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { CheckCircle2, KeyRound } from "lucide-react";

import { supabase } from "@/integrations/supabase/client";
import { normalizePhone } from "@/lib/format";
import { AuthLayout } from "@/components/auth/auth-layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export const Route = createFileRoute("/forgot-password")({
  head: () => ({
    meta: [
      { title: "Reset your password — NESTLY" },
      {
        name: "description",
        content: "Reset your NESTLY password through your email or verified phone.",
      },
      { property: "og:title", content: "Reset your password — NESTLY" },
      {
        property: "og:description",
        content: "Reset your NESTLY password through your email or verified phone.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ForgotPasswordPage,
});

function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [phoneStage, setPhoneStage] = useState<"request" | "verify">("request");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  const emailReset = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setMessage("");
    setPending(true);
    const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setPending(false);
    if (resetError) {
      setError(resetError.message);
      return;
    }
    setMessage("If that email is registered, a secure reset link is on its way.");
  };

  const phoneRequest = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setMessage("");
    setPending(true);
    const { error: otpError } = await supabase.auth.signInWithOtp({
      phone: normalizePhone(phone),
      options: { channel: "sms", shouldCreateUser: false },
    });
    setPending(false);
    if (otpError) {
      setError(otpError.message);
      return;
    }
    setPhoneStage("verify");
    setMessage("Enter the verification code sent to your phone.");
  };

  const phoneReset = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setPending(true);
    const normalized = normalizePhone(phone);
    const { error: verifyError } = await supabase.auth.verifyOtp({
      phone: normalized,
      token: code,
      type: "sms",
    });
    if (verifyError) {
      setPending(false);
      setError(verifyError.message);
      return;
    }
    const { error: updateError } = await supabase.auth.updateUser({ password: newPassword });
    setPending(false);
    if (updateError) {
      setError(updateError.message);
      return;
    }
    await supabase.auth.signOut();
    setMessage("Your password has been reset. You can now sign in with the new password.");
    setPhoneStage("request");
    setCode("");
    setNewPassword("");
  };

  return (
    <AuthLayout
      title="Reset your password"
      description="Use your registered email or a verified phone number. Recovery links and codes expire."
    >
      <Tabs defaultValue="email" className="w-full">
        <TabsList className="grid h-12 w-full grid-cols-2 rounded-2xl">
          <TabsTrigger value="email" className="rounded-xl">
            Email
          </TabsTrigger>
          <TabsTrigger value="phone" className="rounded-xl">
            Verified phone
          </TabsTrigger>
        </TabsList>
        <TabsContent value="email" className="mt-6">
          <form onSubmit={emailReset} className="grid gap-4">
            <div>
              <Label htmlFor="reset-email">Registered email</Label>
              <Input
                id="reset-email"
                type="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="mt-2 h-12 rounded-2xl bg-surface"
              />
            </div>
            <Button type="submit" disabled={pending} className="h-12 rounded-full">
              <KeyRound /> Send reset link
            </Button>
          </form>
        </TabsContent>
        <TabsContent value="phone" className="mt-6">
          {phoneStage === "request" ? (
            <form onSubmit={phoneRequest} className="grid gap-4">
              <div>
                <Label htmlFor="reset-phone">Verified phone number</Label>
                <Input
                  id="reset-phone"
                  type="tel"
                  required
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                  placeholder="+254 7..."
                  className="mt-2 h-12 rounded-2xl bg-surface"
                />
              </div>
              <Button type="submit" disabled={pending} className="h-12 rounded-full">
                Send verification code
              </Button>
            </form>
          ) : (
            <form onSubmit={phoneReset} className="grid gap-4">
              <div>
                <Label htmlFor="reset-code">Verification code</Label>
                <Input
                  id="reset-code"
                  required
                  value={code}
                  onChange={(event) => setCode(event.target.value)}
                  className="mt-2 h-12 rounded-2xl bg-surface"
                />
              </div>
              <div>
                <Label htmlFor="new-password">New password</Label>
                <Input
                  id="new-password"
                  type="password"
                  required
                  minLength={8}
                  value={newPassword}
                  onChange={(event) => setNewPassword(event.target.value)}
                  className="mt-2 h-12 rounded-2xl bg-surface"
                />
              </div>
              <Button
                type="submit"
                disabled={pending || newPassword.length < 8}
                className="h-12 rounded-full"
              >
                Verify and reset password
              </Button>
            </form>
          )}
        </TabsContent>
      </Tabs>
      {message && (
        <p className="mt-5 rounded-2xl bg-success/10 px-4 py-3 text-sm text-success">
          <CheckCircle2 className="mr-2 inline size-4" />
          {message}
        </p>
      )}
      {error && (
        <p
          role="alert"
          className="mt-5 rounded-2xl bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          {error}
        </p>
      )}
      <p className="mt-6 text-center text-sm text-muted-foreground">
        <Link to="/login" className="text-primary">
          Back to sign in
        </Link>
      </p>
    </AuthLayout>
  );
}
