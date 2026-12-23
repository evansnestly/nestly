import { SearchX } from "lucide-react";

export function EmptyProperties({
  title = "No homes match those filters",
  description = "Try widening your budget or choosing a different location.",
}: {
  title?: string;
  description?: string;
}) {
  return (
    <div className="rounded-3xl border border-dashed border-input bg-card/50 px-6 py-16 text-center">
      <SearchX className="mx-auto size-10 text-primary" />
      <h3 className="mt-4 text-xl font-extrabold">{title}</h3>
      <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted-foreground">{description}</p>
    </div>
  );
}
