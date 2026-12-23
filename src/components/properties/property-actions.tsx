import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Flag, MessageCircle, Send } from "lucide-react";
import { toast } from "sonner";

import type { Property } from "@/lib/types";
import { useAuth } from "@/lib/auth-context";
import { createEnquiry, reportListing } from "@/lib/student.functions";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export function EnquiryDialog({ property }: { property: Property }) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [shareEmail, setShareEmail] = useState(false);
  const [sharePhone, setSharePhone] = useState(false);
  const [trap, setTrap] = useState("");
  const sendEnquiry = useServerFn(createEnquiry);
  const mutation = useMutation({
    mutationFn: () =>
      sendEnquiry({ data: { propertyId: property.id, message, shareEmail, sharePhone, trap } }),
    onSuccess: () => {
      toast.success("Your enquiry is saved. The project owner has been notified.");
      setMessage("");
      setOpen(false);
      void queryClient.invalidateQueries({ queryKey: ["student-dashboard"] });
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : "Please try again."),
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="h-12 rounded-full px-6">
          <MessageCircle /> Ask about this home
        </Button>
      </DialogTrigger>
      <DialogContent className="border-border bg-card sm:rounded-3xl">
        <DialogHeader>
          <DialogTitle>Ask about {property.title}</DialogTitle>
          <DialogDescription>
            Your enquiry is private. Choose exactly which contact details to share.
          </DialogDescription>
        </DialogHeader>
        {!user ? (
          <div className="rounded-2xl bg-secondary p-5 text-sm leading-6 text-muted-foreground">
            <p>Sign in or create a free student account to send an enquiry.</p>
            <Button asChild className="mt-4 rounded-full">
              <Link to="/login">Sign in to continue</Link>
            </Button>
          </div>
        ) : (
          <form
            onSubmit={(event) => {
              event.preventDefault();
              mutation.mutate();
            }}
            className="grid gap-4"
          >
            <div>
              <Label htmlFor="enquiry-message">Your question</Label>
              <Textarea
                id="enquiry-message"
                required
                minLength={10}
                maxLength={1000}
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                placeholder="Ask about availability, utilities or a viewing..."
                className="mt-2 min-h-32 rounded-2xl bg-surface"
              />
            </div>
            <div className="grid gap-3 rounded-2xl border border-border p-4">
              <p className="text-sm font-bold">Contact sharing</p>
              <label className="flex items-center gap-3 text-sm text-muted-foreground">
                <Checkbox
                  checked={shareEmail}
                  onCheckedChange={(checked) => setShareEmail(checked === true)}
                />{" "}
                Share my verified email
              </label>
              <label className="flex items-center gap-3 text-sm text-muted-foreground">
                <Checkbox
                  checked={sharePhone}
                  onCheckedChange={(checked) => setSharePhone(checked === true)}
                />{" "}
                Share my verified phone number
              </label>
              <p className="text-xs leading-5 text-muted-foreground">
                Nothing is shared automatically. You can leave both off and still send your
                question.
              </p>
            </div>
            <div className="hidden" aria-hidden="true">
              <Label htmlFor="enquiry-company">Company</Label>
              <Input
                id="enquiry-company"
                tabIndex={-1}
                autoComplete="off"
                value={trap}
                onChange={(event) => setTrap(event.target.value)}
              />
            </div>
            <Button
              type="submit"
              disabled={mutation.isPending || message.trim().length < 10}
              className="h-11 rounded-full"
            >
              <Send /> {mutation.isPending ? "Sending..." : "Send private enquiry"}
            </Button>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}

export function ReportDialog({ property }: { property: Property }) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [details, setDetails] = useState("");
  const report = useServerFn(reportListing);
  const mutation = useMutation({
    mutationFn: () =>
      report({ data: { propertyId: property.id, reason, details: details || undefined } }),
    onSuccess: () => {
      toast.success("Thank you. Your report has been sent for review.");
      setOpen(false);
      setReason("");
      setDetails("");
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : "Please try again."),
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" className="rounded-full text-muted-foreground">
          <Flag /> Report listing
        </Button>
      </DialogTrigger>
      <DialogContent className="border-border bg-card sm:rounded-3xl">
        <DialogHeader>
          <DialogTitle>Report this listing</DialogTitle>
          <DialogDescription>
            Tell us what seems inaccurate or unsafe. Reports are private.
          </DialogDescription>
        </DialogHeader>
        {!user ? (
          <div className="text-sm text-muted-foreground">
            <p>Please sign in to submit a report.</p>
            <Button asChild variant="outline" className="mt-4 rounded-full">
              <Link to="/login">Sign in</Link>
            </Button>
          </div>
        ) : (
          <form
            onSubmit={(event) => {
              event.preventDefault();
              mutation.mutate();
            }}
            className="grid gap-4"
          >
            <div>
              <Label htmlFor="report-reason">Reason</Label>
              <Input
                id="report-reason"
                required
                minLength={3}
                maxLength={120}
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                placeholder="e.g. Incorrect price"
                className="mt-2 h-11 rounded-2xl bg-surface"
              />
            </div>
            <div>
              <Label htmlFor="report-details">Additional details (optional)</Label>
              <Textarea
                id="report-details"
                maxLength={1000}
                value={details}
                onChange={(event) => setDetails(event.target.value)}
                className="mt-2 rounded-2xl bg-surface"
              />
            </div>
            <Button
              type="submit"
              disabled={mutation.isPending || reason.trim().length < 3}
              className="rounded-full"
            >
              <Flag /> {mutation.isPending ? "Submitting..." : "Submit report"}
            </Button>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
