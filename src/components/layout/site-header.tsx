import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Menu, ArrowUpRight } from "lucide-react";

import { useAuth } from "@/lib/auth-context";
import { cn } from "@/lib/utils";
import { NestlyLogo } from "@/components/layout/nestly-logo";
import { Button } from "@/components/ui/button";
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";

const links = [
  { to: "/browse", label: "Browse" },
  { to: "/list-a-house", label: "List a house" },
  { to: "/about", label: "About" },
  { to: "/contact", label: "Contact" },
] as const;

export function SiteHeader({ overlay = false }: { overlay?: boolean }) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);

  return (
    <header className={cn("z-40 w-full", overlay ? "absolute inset-x-0 top-0" : "relative border-b border-border/60 bg-background/80")}>
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-5 sm:px-8 lg:px-10">
        <NestlyLogo />
        <nav className="hidden items-center rounded-full bg-primary p-1.5 text-primary-foreground shadow-xl shadow-primary/15 lg:flex" aria-label="Main navigation">
          {links.map((link) => (
            <Link key={link.to} to={link.to} className="rounded-full px-4 py-2.5 text-[0.68rem] font-extrabold uppercase tracking-[0.16em] transition-colors hover:bg-primary-foreground/15">
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="hidden items-center gap-3 lg:flex">
          <Link to={user ? "/dashboard" : "/login"} className="text-sm font-bold text-foreground transition-colors hover:text-primary">
            {user ? "Dashboard" : "Sign in"}
          </Link>
          {!user && <Button asChild size="sm" className="rounded-full px-5"><Link to="/register">Join Nestly <ArrowUpRight /></Link></Button>}
        </div>
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger asChild>
            <Button variant="outline" size="icon" className="rounded-full lg:hidden" aria-label="Open navigation"><Menu /></Button>
          </SheetTrigger>
          <SheetContent className="border-border bg-background">
            <SheetHeader><SheetTitle><NestlyLogo /></SheetTitle><SheetDescription>Find a home that fits student life.</SheetDescription></SheetHeader>
            <nav className="mt-6 grid gap-2" aria-label="Mobile navigation">
              {links.map((link) => (
                <SheetClose key={link.to} asChild><Link to={link.to} className="rounded-2xl px-4 py-3 text-lg font-bold hover:bg-secondary">{link.label}</Link></SheetClose>
              ))}
              <SheetClose asChild><Link to={user ? "/dashboard" : "/login"} className="rounded-2xl px-4 py-3 text-lg font-bold text-primary hover:bg-secondary">{user ? "Dashboard" : "Sign in"}</Link></SheetClose>
              {!user && <SheetClose asChild><Link to="/register" className="rounded-2xl bg-primary px-4 py-3 text-lg font-bold text-primary-foreground">Create account</Link></SheetClose>}
            </nav>
          </SheetContent>
        </Sheet>
      </div>
    </header>
  );
}
