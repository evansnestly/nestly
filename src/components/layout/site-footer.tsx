import { Link } from "@tanstack/react-router";
import { ArrowUpRight, ShieldCheck } from "lucide-react";

import { useAuth } from "@/lib/auth-context";
import { NestlyLogo } from "@/components/layout/nestly-logo";

export function SiteFooter({ brandTagline }: { brandTagline?: string } = {}) {
  const { user } = useAuth();
  return (
    <footer className="border-t border-border bg-violet-deep/30">
      <div className="mx-auto grid max-w-7xl gap-10 px-5 py-12 sm:px-8 md:grid-cols-[1.4fr_1fr_1fr] lg:px-10">
        <div>
          <NestlyLogo />
          <p className="mt-5 max-w-sm text-sm leading-7 text-muted-foreground">
            {brandTagline ??
              "Tenant housing, made simpler. Discover rentals across Kenya and find your next home with a private tenant account."}
          </p>
          <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-border px-3 py-2 text-xs font-semibold text-muted-foreground">
            <ShieldCheck className="size-4 text-primary" /> Privacy-first by design
          </div>
        </div>
        <div>
          <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-foreground">
            Explore
          </p>
          <div className="mt-4 grid gap-3 text-sm text-muted-foreground">
            <Link to="/browse" className="hover:text-primary">
              Browse homes
            </Link>
            <Link to="/about" className="hover:text-primary">
              About NESTLY
            </Link>
            <Link to="/list-a-house" className="hover:text-primary">
              List a house
            </Link>
            <Link to="/contact" className="hover:text-primary">
              Contact
            </Link>
          </div>
        </div>
        <div>
          <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-foreground">
            Your account
          </p>
          <div className="mt-4 grid gap-3 text-sm text-muted-foreground">
            {!user && (
              <>
                <Link to="/login" className="hover:text-primary">
                  Sign in
                </Link>
                <Link to="/register" className="hover:text-primary">
                  Create account
                </Link>
              </>
            )}
            <Link to="/privacy" className="hover:text-primary">
              Privacy Policy
            </Link>
            <span aria-disabled="true" title="Terms and Conditions page is not available yet">
              Terms and Conditions
            </span>
            <Link to="/contact" className="hover:text-primary">
              Help &amp; Support
            </Link>
            <Link to="/forgot-email" className="inline-flex items-center gap-1 hover:text-primary">
              Account recovery <ArrowUpRight className="size-3.5" />
            </Link>
          </div>
        </div>
      </div>
      <div className="mx-auto flex max-w-7xl flex-col gap-2 border-t border-border px-5 py-5 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-8 lg:px-10">
        <span>© 2026 NESTLY. Tenant housing, made simpler.</span>
        <span>Your personal information stays private.</span>
      </div>
    </footer>
  );
}
