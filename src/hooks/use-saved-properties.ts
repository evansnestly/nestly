import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";

import { useAuth } from "@/lib/auth-context";
import { getSavedPropertyIds, toggleSavedProperty } from "@/lib/student.functions";

export function useSavedProperties() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const toggle = useServerFn(toggleSavedProperty);
  const savedQuery = useQuery({
    queryKey: ["saved-property-ids", user?.id],
    queryFn: () => getSavedPropertyIds(),
    enabled: Boolean(user),
  });

  const mutation = useMutation({
    mutationFn: (input: { propertyId: string; save: boolean }) => toggle({ data: input }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["saved-property-ids"] });
      void queryClient.invalidateQueries({ queryKey: ["student-dashboard"] });
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : "Please try again."),
  });

  const toggleProperty = (propertyId: string) => {
    if (!user) {
      toast.info("Sign in to save homes to your account.");
      return;
    }
    const save = !(savedQuery.data ?? []).includes(propertyId);
    mutation.mutate({ propertyId, save });
  };

  return {
    savedIds: savedQuery.data ?? [],
    toggleProperty,
    pending: mutation.isPending,
    isSignedIn: Boolean(user),
  };
}
