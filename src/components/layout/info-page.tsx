import type { ReactNode } from "react";

import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";

export function InfoPage({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow: string;
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <main>
        <section className="bg-hero">
          <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8 lg:px-10">
            <p className="font-accent text-5xl text-primary">{eyebrow}</p>
            <h1 className="mt-2 max-w-3xl text-5xl font-extrabold tracking-[-0.06em] sm:text-6xl">
              {title}
            </h1>
            <p className="mt-4 max-w-2xl text-sm leading-7 text-muted-foreground">{description}</p>
          </div>
        </section>
        <section className="mx-auto max-w-7xl px-5 py-12 sm:px-8 lg:px-10">{children}</section>
      </main>
      <SiteFooter />
    </div>
  );
}

export function InfoCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <article className="rounded-3xl border border-border bg-card p-6">
      <h2 className="text-xl font-extrabold tracking-tight">{title}</h2>
      <div className="mt-3 text-sm leading-7 text-muted-foreground">{children}</div>
    </article>
  );
}
