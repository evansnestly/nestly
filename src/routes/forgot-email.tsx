import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { CheckCircle2, Send } from "lucide-react";

import { submitRecoveryRequest } from "@/lib/student.functions";
import { AuthLayout } from "@/components/auth/auth-layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export const Route = createFileRoute("/forgot-email")({
  head: () => ({
    meta: [
      { title: "Recover your NESTLY account" },
      {
        name: "description",
        content: "Request secure help recovering your NESTLY account without revealing your email.",
      },
      { property: "og:title", content: "Recover your NESTLY account" },
      {
        property: "og:description",
        content: "Request secure help recovering your NESTLY account without revealing your email.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ForgotEmailPage,
});

function ForgotEmailPage() {
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [details, setDetails] = useState("");
  const [trap, setTrap] = useState("");
  const [sent, setSent] = useState(false);
  const submit = useServerFn(submitRecoveryRequest);
  const mutation = useMutation({
    mutationFn: () =>
      submit({
        data: { fullName, phone: phone || undefined, details: details || undefined, trap },
      }),
    onSuccess: () => setSent(true),
  });

  if (sent)
    return (
      <AuthLayout
        title="Request received"
        description="Your privacy is protected throughout recovery."
      >
        <div className="rounded-3xl border border-primary/30 bg-primary/10 p-6 text-center">
          <CheckCircle2 className="mx-auto size-10 text-primary" />
          <p className="mt-4 text-sm leading-7 text-muted-foreground">
            If your details can be matched to an account, the NESTLY team will use the secure
            recovery process. We never reveal registered email addresses here.
          </p>
          <Button asChild variant="outline" className="mt-6 rounded-full">
            <Link to="/login">Back to sign in</Link>
          </Button>
        </div>
      </AuthLayout>
    );

  return (
    <AuthLayout
      title="Forgot your email?"
      description="Submit a private recovery request. Do not include passwords or verification codes."
    >
      <form
        onSubmit={(event) => {
          event.preventDefault();
          mutation.mutate();
        }}
        className="grid gap-4"
      >
        <div>
          <Label htmlFor="recovery-name">Full name</Label>
          <Input
            id="recovery-name"
            required
            value={fullName}
            onChange={(event) => setFullName(event.target.value)}
            className="mt-2 h-12 rounded-2xl bg-surface"
          />
        </div>
        <div>
          <Label htmlFor="recovery-phone">
            Verified phone number{" "}
            <span className="font-normal text-muted-foreground">(if available)</span>
          </Label>
          <Input
            id="recovery-phone"
            type="tel"
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
            className="mt-2 h-12 rounded-2xl bg-surface"
          />
        </div>
        <div>
          <Label htmlFor="recovery-details">
            Anything that helps us identify your account{" "}
            <span className="font-normal text-muted-foreground">(optional)</span>
          </Label>
          <Textarea
            id="recovery-details"
            maxLength={1000}
            value={details}
            onChange={(event) => setDetails(event.target.value)}
            className="mt-2 rounded-2xl bg-surface"
            placeholder="For example, a property you enquired about."
          />
        </div>
        <div className="hidden" aria-hidden="true">
          <Label htmlFor="recovery-company">Company</Label>
          <Input
            id="recovery-company"
            tabIndex={-1}
            value={trap}
            onChange={(event) => setTrap(event.target.value)}
          />
        </div>
        {mutation.error && (
          <p role="alert" className="text-sm text-destructive">
            {mutation.error.message}
          </p>
        )}
        <Button
          type="submit"
          disabled={mutation.isPending || fullName.trim().length < 2}
          className="h-12 rounded-full"
        >
          <Send />
          {mutation.isPending ? "Submitting..." : "Request secure recovery"}
        </Button>
        <p className="text-center text-sm text-muted-foreground">
          <Link to="/login" className="text-primary">
            Back to sign in
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
}
