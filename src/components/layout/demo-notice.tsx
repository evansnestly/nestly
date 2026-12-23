import { Info } from "lucide-react";

export function DemoNotice() {
  return (
    <div className="flex items-start gap-3 rounded-2xl border border-primary/25 bg-primary/10 px-4 py-3 text-sm leading-6 text-foreground">
      <Info className="mt-0.5 size-4 shrink-0 text-primary" />
      <p>
        <strong>Demonstration listings.</strong> These homes show how Nestly works. They are sample
        properties, not live rental offers.
      </p>
    </div>
  );
}
