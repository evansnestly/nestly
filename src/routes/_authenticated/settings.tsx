import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { CheckCircle2, KeyRound, Mail, Phone, ShieldCheck, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { normalizePhone } from "@/lib/format";
import { requestAccountDeletion, updateMyProfile } from "@/lib/student.functions";
import type { Profile } from "@/lib/types";
import { useStudentDashboard } from "@/hooks/use-student-dashboard";
import { DashboardSection, DashboardShell } from "@/components/dashboard/dashboard-shell";
import { DashboardError, DashboardLoading } from "@/components/dashboard/dashboard-loading";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const phoneCountryCodes: Record<string, string> = {
  "+254": "Kenya",
  "+256": "Uganda",
  "+255": "Tanzania",
  "+250": "Rwanda",
  "+1": "United States/Canada",
  "+44": "United Kingdom",
};

export const Route = createFileRoute("/_authenticated/settings")({
  head: () => ({
    meta: [
      { title: "Account settings — NESTLY" },
      {
        name: "description",
        content: "Manage your NESTLY tenant profile, privacy, security and account deletion.",
      },
      { property: "og:title", content: "Account settings — NESTLY" },
      {
        property: "og:description",
        content: "Manage your NESTLY tenant profile, privacy, security and account deletion.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: SettingsPage,
});

function SettingsPage() {
  return (
    <DashboardShell
      title="Account settings"
      description="Keep your details current and decide exactly what NESTLY shares."
    >
      <SettingsContent />
    </DashboardShell>
  );
}

export function SettingsContent() {
  const { data, isLoading, error } = useStudentDashboard();
  if (isLoading) return <DashboardLoading />;
  if (error || !data) return <DashboardError />;
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <ProfileSection profile={data.profile} />
      <EmailSection />
      <PhoneSection profile={data.profile} />
      <PasswordSection />
      <PrivacySection profile={data.profile} />
      <DeletionSection />
    </div>
  );
}

function ProfileSection({ profile }: { profile: Profile | null }) {
  const queryClient = useQueryClient();
  const update = useServerFn(updateMyProfile);
  const [fullName, setFullName] = useState(profile?.full_name ?? "");
  useEffect(() => {
    if (profile) setFullName(profile.full_name);
  }, [profile]);
  const mutation = useMutation({
    mutationFn: () => update({ data: { fullName } }),
    onSuccess: () => {
      toast.success("Your name has been updated.");
      void queryClient.invalidateQueries({ queryKey: ["student-dashboard"] });
    },
    onError: (error) => toast.error(error.message),
  });
  return (
    <DashboardSection title="Your profile">
      <form
        onSubmit={(event) => {
          event.preventDefault();
          mutation.mutate();
        }}
        className="grid gap-4"
      >
        <div>
          <Label htmlFor="settings-name">Full name</Label>
          <Input
            id="settings-name"
            required
            minLength={2}
            maxLength={100}
            value={fullName}
            onChange={(event) => setFullName(event.target.value)}
            className="mt-2 h-11 rounded-2xl bg-surface"
          />
        </div>
        <p className="text-xs leading-5 text-muted-foreground">
          NESTLY never asks for your course, year of study, school ID or residential address.
        </p>
        <Button
          type="submit"
          disabled={mutation.isPending || fullName.trim().length < 2}
          className="w-fit rounded-full"
        >
          Save name
        </Button>
      </form>
    </DashboardSection>
  );
}

function EmailSection() {
  const { user } = useAuth();
  const [email, setEmail] = useState(user?.email ?? "");
  useEffect(() => {
    if (user?.email) setEmail(user.email);
  }, [user?.email]);
  const mutation = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.auth.updateUser({ email: email.trim() });
      if (error) throw error;
    },
    onSuccess: () => toast.success("Check your new email address to verify the change."),
    onError: (error) => toast.error(error.message),
  });
  return (
    <DashboardSection title="Email address" action={<Mail className="size-5 text-primary" />}>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          mutation.mutate();
        }}
        className="grid gap-4"
      >
        <div>
          <Label htmlFor="settings-email">Email</Label>
          <Input
            id="settings-email"
            type="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="mt-2 h-11 rounded-2xl bg-surface"
          />
        </div>
        <p className="text-xs leading-5 text-muted-foreground">
          Changing your email requires verification. Your current address stays active until the
          change is confirmed.
        </p>
        <Button type="submit" disabled={mutation.isPending} className="w-fit rounded-full">
          Update email
        </Button>
      </form>
    </DashboardSection>
  );
}

export function PhoneSection({
  profile,
  showCountryCodeSelector = false,
}: {
  profile: Profile | null;
  showCountryCodeSelector?: boolean;
}) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const updateProfile = useServerFn(updateMyProfile);
  const [countryCode, setCountryCode] = useState("+254");
  const [phone, setPhone] = useState(user?.phone ?? profile?.phone ?? "");
  const [pendingPhone, setPendingPhone] = useState("");
  const [code, setCode] = useState("");
  const [verifying, setVerifying] = useState(false);
  useEffect(() => {
    const savedPhone = user?.phone ?? profile?.phone ?? "";
    const savedCode =
      Object.keys(phoneCountryCodes).find((code) => savedPhone.startsWith(code)) ?? "+254";
    setCountryCode(savedCode);
    setPhone(
      showCountryCodeSelector && savedPhone.startsWith(savedCode)
        ? savedPhone.slice(savedCode.length)
        : savedPhone,
    );
  }, [showCountryCodeSelector, user?.phone, profile?.phone]);

  const requestMutation = useMutation({
    mutationFn: async () => {
      const localNumber = phone.replace(/[\s()-]/g, "");
      const digits = localNumber.replace(/\D/g, "");
      const countryDigits = countryCode.slice(1);
      const nationalNumber = digits.startsWith(countryDigits)
        ? digits.slice(countryDigits.length)
        : digits.replace(/^0/, "");
      const normalized =
        showCountryCodeSelector && !localNumber.startsWith("+")
          ? normalizePhone(`${countryCode}${nationalNumber}`)
          : normalizePhone(phone);
      const { error } = await supabase.auth.updateUser({ phone: normalized });
      if (error) throw error;
      return normalized;
    },
    onSuccess: (normalized) => {
      setPendingPhone(normalized);
      setVerifying(true);
      toast.success("Enter the verification code sent to your phone.");
    },
    onError: (error) => toast.error(error.message),
  });
  const verifyMutation = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.auth.verifyOtp({
        phone: pendingPhone,
        token: code,
        type: "phone_change",
      });
      if (error) throw error;
      await updateProfile({ data: { phone: pendingPhone } });
    },
    onSuccess: () => {
      toast.success("Your phone number is verified.");
      setVerifying(false);
      setCode("");
      void queryClient.invalidateQueries({ queryKey: ["student-dashboard"] });
      void queryClient.invalidateQueries({ queryKey: ["management"] });
    },
    onError: (error) => toast.error(error.message),
  });
  const removeMutation = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.auth.updateUser({ phone: "" });
      if (error) throw error;
      await updateProfile({ data: { phone: null } });
    },
    onSuccess: () => {
      toast.success("Your phone number has been removed.");
      setPhone("");
      setVerifying(false);
      void queryClient.invalidateQueries({ queryKey: ["student-dashboard"] });
      void queryClient.invalidateQueries({ queryKey: ["management"] });
    },
    onError: (error) => toast.error(error.message),
  });

  return (
    <DashboardSection title="Phone number" action={<Phone className="size-5 text-primary" />}>
      <div className="grid gap-4">
        <div>
          <Label htmlFor="settings-phone">
            Phone number <span className="font-normal text-muted-foreground">(optional)</span>
          </Label>
          <div className="mt-2 grid grid-cols-[130px_minmax(0,1fr)] gap-2">
            {showCountryCodeSelector && (
              <Select value={countryCode} onValueChange={setCountryCode}>
                <SelectTrigger aria-label="Country calling code" className="h-11 rounded-2xl">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(phoneCountryCodes).map(([code, country]) => (
                    <SelectItem key={code} value={code}>
                      {code} {country}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
            <Input
              id="settings-phone"
              type="tel"
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              placeholder={showCountryCodeSelector ? "712 345 678" : "+254 7..."}
              className="h-11 rounded-2xl bg-surface"
            />
          </div>
        </div>
        {user?.phone_confirmed_at && (
          <p className="inline-flex items-center gap-2 text-xs font-bold text-success">
            <CheckCircle2 className="size-4" /> Verified for phone sign-in
          </p>
        )}
        {verifying ? (
          <form
            onSubmit={(event) => {
              event.preventDefault();
              verifyMutation.mutate();
            }}
            className="grid gap-3 rounded-2xl bg-secondary p-4"
          >
            <Label htmlFor="phone-code">Verification code</Label>
            <Input
              id="phone-code"
              required
              value={code}
              onChange={(event) => setCode(event.target.value)}
              className="h-11 rounded-2xl bg-surface"
            />
            <Button type="submit" disabled={verifyMutation.isPending} className="rounded-full">
              Verify phone
            </Button>
          </form>
        ) : (
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              onClick={() => requestMutation.mutate()}
              disabled={requestMutation.isPending || phone.trim().length < 7}
              className="rounded-full"
            >
              {user?.phone ? "Change or verify phone" : "Add and verify phone"}
            </Button>
            {user?.phone && (
              <Button
                type="button"
                variant="outline"
                onClick={() => removeMutation.mutate()}
                disabled={removeMutation.isPending}
                className="rounded-full"
              >
                Remove
              </Button>
            )}
          </div>
        )}
        <p className="text-xs leading-5 text-muted-foreground">
          Phone sign-in and SMS recovery work only after the number is verified. SMS delivery
          depends on the phone provider being enabled.
        </p>
      </div>
    </DashboardSection>
  );
}

function PasswordSection() {
  const [currentPassword, setCurrentPassword] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const mutation = useMutation({
    mutationFn: async () => {
      if (password.length < 8) throw new Error("Use at least 8 characters.");
      if (password !== confirm) throw new Error("Passwords do not match.");
      const { error } = await supabase.auth.updateUser({
        password,
        current_password: currentPassword,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Your password has been changed.");
      setCurrentPassword("");
      setPassword("");
      setConfirm("");
    },
    onError: (error) => toast.error(error.message),
  });
  return (
    <DashboardSection title="Change password" action={<KeyRound className="size-5 text-primary" />}>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          mutation.mutate();
        }}
        className="grid gap-4"
      >
        <div>
          <Label htmlFor="current-password">Current password</Label>
          <Input
            id="current-password"
            type="password"
            required
            autoComplete="current-password"
            value={currentPassword}
            onChange={(event) => setCurrentPassword(event.target.value)}
            className="mt-2 h-11 rounded-2xl bg-surface"
          />
        </div>
        <div>
          <Label htmlFor="settings-new-password">New password</Label>
          <Input
            id="settings-new-password"
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="mt-2 h-11 rounded-2xl bg-surface"
          />
        </div>
        <div>
          <Label htmlFor="settings-confirm-password">Confirm new password</Label>
          <Input
            id="settings-confirm-password"
            type="password"
            required
            autoComplete="new-password"
            value={confirm}
            onChange={(event) => setConfirm(event.target.value)}
            className="mt-2 h-11 rounded-2xl bg-surface"
          />
        </div>
        <Button type="submit" disabled={mutation.isPending} className="w-fit rounded-full">
          Change password
        </Button>
      </form>
    </DashboardSection>
  );
}

function PrivacySection({ profile }: { profile: Profile | null }) {
  const queryClient = useQueryClient();
  const update = useServerFn(updateMyProfile);
  const mutation = useMutation({
    mutationFn: (input: { shareEmail?: boolean; sharePhone?: boolean }) => update({ data: input }),
    onSuccess: () => {
      toast.success("Your privacy choices have been saved.");
      void queryClient.invalidateQueries({ queryKey: ["student-dashboard"] });
    },
    onError: (error) => toast.error(error.message),
  });
  return (
    <DashboardSection
      title="Privacy choices"
      action={<ShieldCheck className="size-5 text-primary" />}
    >
      <div className="grid gap-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <Label htmlFor="share-email">Share email by default</Label>
            <p className="mt-1 text-xs leading-5 text-muted-foreground">
              You can still change this for each enquiry.
            </p>
          </div>
          <Switch
            id="share-email"
            checked={profile?.share_email ?? false}
            onCheckedChange={(checked) => mutation.mutate({ shareEmail: checked })}
            disabled={mutation.isPending}
          />
        </div>
        <div className="flex items-start justify-between gap-4">
          <div>
            <Label htmlFor="share-phone">Share phone by default</Label>
            <p className="mt-1 text-xs leading-5 text-muted-foreground">
              Off means your phone stays private.
            </p>
          </div>
          <Switch
            id="share-phone"
            checked={profile?.share_phone ?? false}
            onCheckedChange={(checked) => mutation.mutate({ sharePhone: checked })}
            disabled={mutation.isPending}
          />
        </div>
        <p className="rounded-2xl bg-secondary p-4 text-xs leading-5 text-muted-foreground">
          Your personal information is never public and is not automatically available to landlords.
        </p>
      </div>
    </DashboardSection>
  );
}

function DeletionSection() {
  const request = useServerFn(requestAccountDeletion);
  const [reason, setReason] = useState("");
  const [done, setDone] = useState(false);
  const mutation = useMutation({
    mutationFn: () => request({ data: { reason: reason || undefined } }),
    onSuccess: () => setDone(true),
    onError: (error) => toast.error(error.message),
  });
  return (
    <DashboardSection
      title="Request account deletion"
      action={<Trash2 className="size-5 text-destructive" />}
      className="border-destructive/30 lg:col-span-2"
    >
      {done ? (
        <p className="rounded-2xl bg-success/10 p-4 text-sm text-success">
          Your request has been recorded. The NESTLY team will follow the secure deletion process.
        </p>
      ) : (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            mutation.mutate();
          }}
          className="grid gap-4"
        >
          <p className="text-sm leading-6 text-muted-foreground">
            Request deletion of your account and personal data. This creates a secure request; it
            does not delete your account immediately.
          </p>
          <div>
            <Label htmlFor="deletion-reason">
              Reason <span className="font-normal text-muted-foreground">(optional)</span>
            </Label>
            <Textarea
              id="deletion-reason"
              maxLength={1000}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              className="mt-2 rounded-2xl bg-surface"
            />
          </div>
          <Button
            type="submit"
            variant="destructive"
            disabled={mutation.isPending}
            className="w-fit rounded-full"
          >
            Request deletion
          </Button>
        </form>
      )}
    </DashboardSection>
  );
}
