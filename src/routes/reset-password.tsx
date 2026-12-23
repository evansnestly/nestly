import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { CheckCircle2 } from "lucide-react";

import { supabase } from "@/integrations/supabase/client";
import { AuthLayout } from "@/components/auth/auth-layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Choose a new password — Nestly" },
      {
        name: "description",
        content: "Choose a new password after opening your secure Nestly recovery link.",
      },
      { property: "og:title", content: "Choose a new password — Nestly" },
      {
        property: "og:description",
        content: "Choose a new password after opening your secure Nestly recovery link.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ResetPasswordPage,
});

function ResetPasswordPage() {
  const navigate = useNavigate();
  const [ready, setReady] = useState(false);
  const [checked, setChecked] = useState(false);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.hash.replace(/^#/, ""));
    setReady(params.get("type") === "recovery");
    setChecked(true);
    return undefined;
  }, []);

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    if (password.length < 8) {
      setError("Use at least 8 characters.");
      return;
    }
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }
    setPending(true);
    const { error: updateError } = await supabase.auth.updateUser({ password });
    setPending(false);
    if (updateError) {
      setError(updateError.message);
      return;
    }
    setDone(true);
    await supabase.auth.signOut();
  };

  if (done)
    return (
      <AuthLayout title="Password updated" description="Your new password is ready to use.">
        <div className="rounded-3xl border border-success/30 bg-success/10 p-6 text-center">
          <CheckCircle2 className="mx-auto size-10 text-success" />
          <Button className="mt-6 rounded-full" onClick={() => void navigate({ to: "/login" })}>
            Sign in
          </Button>
        </div>
      </AuthLayout>
    );
  if (checked && !ready)
    return (
      <AuthLayout
        title="Recovery link needed"
        description="Open the secure link from your password reset email to continue."
      >
        <Button asChild className="rounded-full">
          <Link to="/forgot-password">Request a new link</Link>
        </Button>
      </AuthLayout>
    );

  return (
    <AuthLayout
      title="Choose a new password"
      description="This recovery link is secure and expires. Your new password must be at least 8 characters."
    >
      <form onSubmit={submit} className="grid gap-4">
        <div>
          <Label htmlFor="recovery-new-password">New password</Label>
          <Input
            id="recovery-new-password"
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="mt-2 h-12 rounded-2xl bg-surface"
          />
        </div>
        <div>
          <Label htmlFor="recovery-confirm-password">Confirm new password</Label>
          <Input
            id="recovery-confirm-password"
            type="password"
            required
            autoComplete="new-password"
            value={confirm}
            onChange={(event) => setConfirm(event.target.value)}
            className="mt-2 h-12 rounded-2xl bg-surface"
          />
        </div>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        <Button type="submit" disabled={pending} className="h-12 rounded-full">
          {pending ? "Updating..." : "Update password"}
        </Button>
      </form>
    </AuthLayout>
  );
}
