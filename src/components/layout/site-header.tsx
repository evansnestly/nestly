import { useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { LogOut, Menu } from "lucide-react";
import { toast } from "sonner";

import { useAuth } from "@/lib/auth-context";
import { cn } from "@/lib/utils";
import { NestlyLogo } from "@/components/layout/nestly-logo";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

const links = [
  { to: "/", label: "Home" },
  { to: "/accommodation", label: "Explore" },
  { to: "/inquiry", label: "Send Inquiry" },
  { to: "/list-a-house", label: "For Landlords" },
  { to: "/account", label: "Account" },
  { to: "/about", label: "About" },
  { to: "/contact", label: "Contact" },
  { to: "/privacy", label: "Privacy" },
  { to: "/terms", label: "Terms" },
] as const;

export function SiteHeader({ overlay = false }: { overlay?: boolean }) {
  const { loading, user } = useAuth();
  const hasLandlordAccount = user?.user_metadata.account_type === "landlord";
  const [open, setOpen] = useState(false);
  const handleSignOut = useSignOutAction(() => setOpen(false));

  return (
    <header
      className={cn(
        "z-40 w-full",
        overlay
          ? "absolute inset-x-0 top-0"
          : "relative border-b border-border/60 bg-background/80",
      )}
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-5 sm:px-8 lg:px-10">
        <NestlyLogo />
        <nav
          className="mr-auto ml-4 hidden items-center rounded-full bg-primary p-1.5 text-primary-foreground shadow-xl shadow-primary/15 xl:flex"
          aria-label="Main navigation"
        >
          {links.map((link) => (
            <Link
              key={link.label}
              to={link.to}
              className="rounded-full px-3 py-2.5 text-[0.65rem] font-extrabold uppercase tracking-[0.12em] transition-colors hover:bg-primary-foreground/15"
            >
              {link.label}
            </Link>
          ))}
        </nav>
        {!loading && user && (
          <div className="hidden items-center gap-3 xl:flex">
            <Link
              to={hasLandlordAccount ? "/landlord/dashboard" : "/dashboard"}
              className="text-sm font-bold text-foreground transition-colors hover:text-primary"
            >
              Dashboard
            </Link>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => void handleSignOut()}
              className="rounded-full text-muted-foreground"
            >
              <LogOut /> Sign out
            </Button>
          </div>
        )}
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger asChild>
            <Button
              variant="outline"
              size="icon"
              className="rounded-full xl:hidden"
              aria-label="Open navigation"
            >
              <Menu />
            </Button>
          </SheetTrigger>
          <SheetContent className="border-border bg-background">
            <SheetHeader>
              <SheetTitle>
                <NestlyLogo />
              </SheetTitle>
              <SheetDescription>Find a home that fits your life.</SheetDescription>
            </SheetHeader>
            <nav className="mt-6 grid gap-2" aria-label="Mobile navigation">
              {links.map((link) => (
                <SheetClose key={link.label} asChild>
                  <Link
                    to={link.to}
                    className="rounded-2xl px-4 py-3 text-lg font-bold hover:bg-secondary"
                  >
                    {link.label}
                  </Link>
                </SheetClose>
              ))}
              {!loading && user && (
                <>
                  <SheetClose asChild>
                    <Link
                      to={hasLandlordAccount ? "/landlord/dashboard" : "/dashboard"}
                      className="rounded-2xl px-4 py-3 text-lg font-bold text-primary hover:bg-secondary"
                    >
                      Dashboard
                    </Link>
                  </SheetClose>
                  <button
                    type="button"
                    onClick={() => void handleSignOut()}
                    className="flex items-center gap-2 rounded-2xl px-4 py-3 text-left text-lg font-bold text-muted-foreground hover:bg-secondary"
                  >
                    <LogOut className="size-5" /> Sign out
                  </button>
                </>
              )}
            </nav>
          </SheetContent>
        </Sheet>
      </div>
    </header>
  );
}

export function DashboardSignOutButton() {
  const handleSignOut = useSignOutAction();

  return (
    <Button
      variant="outline"
      onClick={() => void handleSignOut()}
      className="shrink-0 rounded-full"
    >
      <LogOut /> Sign out
    </Button>
  );
}

function useSignOutAction(onSignedOut?: () => void) {
  const { signOut } = useAuth();
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  return async () => {
    try {
      await signOut();
      await queryClient.cancelQueries();
      queryClient.clear();
      onSignedOut?.();
      await navigate({ to: "/login", replace: true });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not sign out. Please try again.");
    }
  };
}
