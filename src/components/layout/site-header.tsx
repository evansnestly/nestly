import { useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowUpRight, LogOut, Menu } from "lucide-react";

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
  { to: "/browse", label: "Browse" },
  { to: "/list-a-house", label: "List a house" },
  { to: "/about", label: "About" },
  { to: "/contact", label: "Contact" },
] as const;

const homepageLinks = [
  { to: "/", label: "Home" },
  { to: "/browse", label: "Find Accommodation" },
  { href: "#how-it-works", label: "How It Works" },
  { to: "/about", label: "About Us" },
  { to: "/contact", label: "Contact Us" },
] as const;

type NavigationItem = (typeof links)[number] | (typeof homepageLinks)[number];

export function SiteHeader({
  overlay = false,
  homepage = false,
}: {
  overlay?: boolean;
  homepage?: boolean;
}) {
  const { loading, user, signOut } = useAuth();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const navigationLinks = homepage ? homepageLinks : links;

  const handleSignOut = async () => {
    await queryClient.cancelQueries();
    queryClient.clear();
    await signOut();
    setOpen(false);
    await navigate({ to: "/login", replace: true });
  };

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
          className="hidden items-center rounded-full bg-primary p-1.5 text-primary-foreground shadow-xl shadow-primary/15 xl:flex"
          aria-label="Main navigation"
        >
          {navigationLinks.map((link) => (
            <NavigationLink
              key={link.label}
              link={link}
              className="rounded-full px-3 py-2.5 text-[0.65rem] font-extrabold uppercase tracking-[0.12em] transition-colors hover:bg-primary-foreground/15"
            />
          ))}
        </nav>
        {!loading && (
          <div className="hidden items-center gap-3 xl:flex">
            <Link
              to={user ? "/dashboard" : "/login"}
              className="text-sm font-bold text-foreground transition-colors hover:text-primary"
            >
              {user ? "Dashboard" : homepage ? "Log In" : "Sign in"}
            </Link>
            {user ? (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => void handleSignOut()}
                className="rounded-full text-muted-foreground"
              >
                <LogOut /> Sign out
              </Button>
            ) : (
              <Button asChild size="sm" className="rounded-full px-5">
                <Link to="/register">
                  {homepage ? "Sign Up" : "Join NESTLY"} <ArrowUpRight />
                </Link>
              </Button>
            )}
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
              <SheetDescription>Find a home that fits student life.</SheetDescription>
            </SheetHeader>
            <nav className="mt-6 grid gap-2" aria-label="Mobile navigation">
              {navigationLinks.map((link) => (
                <SheetClose key={link.label} asChild>
                  <NavigationLink
                    link={link}
                    className="rounded-2xl px-4 py-3 text-lg font-bold hover:bg-secondary"
                  />
                </SheetClose>
              ))}
              {!loading && (
                <>
                  <SheetClose asChild>
                    <Link
                      to={user ? "/dashboard" : "/login"}
                      className="rounded-2xl px-4 py-3 text-lg font-bold text-primary hover:bg-secondary"
                    >
                      {user ? "Dashboard" : homepage ? "Log In" : "Sign in"}
                    </Link>
                  </SheetClose>
                  {user ? (
                    <button
                      type="button"
                      onClick={() => void handleSignOut()}
                      className="flex items-center gap-2 rounded-2xl px-4 py-3 text-left text-lg font-bold text-muted-foreground hover:bg-secondary"
                    >
                      <LogOut className="size-5" /> Sign out
                    </button>
                  ) : (
                    <SheetClose asChild>
                      <Link
                        to="/register"
                        className="rounded-2xl bg-primary px-4 py-3 text-lg font-bold text-primary-foreground"
                      >
                        {homepage ? "Sign Up" : "Create account"}
                      </Link>
                    </SheetClose>
                  )}
                </>
              )}
            </nav>
          </SheetContent>
        </Sheet>
      </div>
    </header>
  );
}

function NavigationLink({ link, className }: { link: NavigationItem; className: string }) {
  if ("href" in link) {
    return (
      <a href={link.href} className={className}>
        {link.label}
      </a>
    );
  }
  return (
    <Link to={link.to} className={className}>
      {link.label}
    </Link>
  );
}
