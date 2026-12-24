import { useQuery } from "@tanstack/react-query";

import { useAuth } from "@/lib/auth-context";
import { getStudentDashboard } from "@/lib/student.functions";

export function useStudentDashboard() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["student-dashboard", user?.id],
    queryFn: () => getStudentDashboard(),
    enabled: Boolean(user),
  });
}
