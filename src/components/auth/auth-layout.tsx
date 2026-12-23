import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, LockKeyhole, ShieldCheck, Sparkles } from "lucide-react";

import { NestlyLogo } from "@/components/layout/nestly-logo";

export function AuthLayout({
  children,
  title,
  description,
}: {
  children: ReactNode;
  title: string;
  description: string;
}) {
  return (
    <main className="min-h-screen bg-background lg:grid lg:grid-cols-[0.9fr_1.1fr]">
      <section className="relative hidden overflow-hidden bg-hero p-12 lg:flex lg:flex-col lg:justify-between">
        <div className="absolute inset-0 bg-aurora" />
        <div className="relative">
          <NestlyLogo />
        </div>
        <div className="relative max-w-lg">
          <p className="font-accent text-5xl text-primary">your next chapter</p>
          <h2 className="mt-3 text-5xl font-extrabold leading-[1.05] tracking-[-0.06em]">
            A home should feel like a possibility.
          </h2>
          <p className="mt-6 max-w-md text-base leading-7 text-muted-foreground">
            Nestly brings student housing, clear prices and privacy-first enquiries into one calm
            place.
          </p>
          <div className="mt-10 grid gap-4 text-sm text-foreground">
            <span className="flex items-center gap-3">
              <ShieldCheck className="size-5 text-primary" /> Your personal details stay private.
            </span>
            <span className="flex items-center gap-3">
              <LockKeyhole className="size-5 text-primary" /> Secure account recovery and
              verification.
            </span>
            <span className="flex items-center gap-3">
              <Sparkles className="size-5 text-primary" /> Save homes and return when you are ready.
            </span>
          </div>
        </div>
        <p className="relative text-xs uppercase tracking-[0.2em] text-muted-foreground">
          Made for students in Kenya
        </p>
      </section>
      <section className="flex min-h-screen flex-col px-5 py-6 sm:px-10 lg:px-16">
        <div className="flex items-center justify-between lg:justify-end">
          <div className="lg:hidden">
            <NestlyLogo />
          </div>
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-sm font-bold text-muted-foreground hover:text-primary"
          >
            <ArrowLeft className="size-4" /> Back home
          </Link>
        </div>
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-10">
          <div className="mb-8">
            <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-primary">
              Nestly account
            </p>
            <h1 className="mt-3 text-4xl font-extrabold tracking-[-0.05em]">{title}</h1>
            <p className="mt-3 text-sm leading-6 text-muted-foreground">{description}</p>
          </div>
          {children}
        </div>
      </section>
    </main>
  );
}
