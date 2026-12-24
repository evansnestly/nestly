import { Link } from "@tanstack/react-router";
import { House } from "lucide-react";

import { cn } from "@/lib/utils";

export function NestlyLogo({ className }: { className?: string }) {
  return (
    <Link
      to="/"
      className={cn("group inline-flex items-center gap-3", className)}
      aria-label="NESTLY home"
    >
      <span className="grid size-10 place-items-center rounded-2xl bg-primary text-primary-foreground shadow-lg shadow-primary/20 transition-transform group-hover:-rotate-3">
        <House className="size-5" strokeWidth={2.4} />
      </span>
      <span className="text-2xl font-extrabold tracking-[-0.06em] text-foreground">
        NESTLY<span className="text-primary">.</span>
      </span>
    </Link>
  );
}
