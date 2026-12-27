import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useAuth } from "@/lib/auth-context";
import { getMyRoles } from "@/lib/management.functions";
export function useManagementRoles() {
  const { user } = useAuth();
  const getRoles = useServerFn(getMyRoles);
  return useQuery({
    queryKey: ["my-roles", user?.id],
    queryFn: () => getRoles(),
    enabled: !!user,
    retry: false,
  });
}
