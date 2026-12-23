import { queryOptions } from "@tanstack/react-query";

import { getPropertyBySlug, listProperties } from "@/lib/properties.functions";
import type { PropertyFilters } from "@/lib/types";

export function propertyListQuery(filters: PropertyFilters) {
  return queryOptions({
    queryKey: ["properties", filters],
    queryFn: () => listProperties({ data: filters }),
  });
}

export function propertyDetailQuery(slug: string) {
  return queryOptions({
    queryKey: ["property", slug],
    queryFn: () => getPropertyBySlug({ data: { slug } }),
  });
}
