import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useStudentDashboard } from "@/hooks/use-student-dashboard";
import { useSavedProperties } from "@/hooks/use-saved-properties";

const state = vi.hoisted(() => ({ userId: "student-a" }));
vi.mock("@/lib/auth-context", () => ({ useAuth: () => ({ user: { id: state.userId } }) }));
vi.mock("@tanstack/react-start", () => ({ useServerFn: (fn: unknown) => fn }));
vi.mock("@/lib/student.functions", () => ({
  getStudentDashboard: vi.fn(async () => ({ profile: { id: state.userId } })),
  getSavedPropertyIds: vi.fn(async () => [`home-for-${state.userId}`]),
  toggleSavedProperty: vi.fn(),
}));

describe("private student cache", () => {
  beforeEach(() => {
    state.userId = "student-a";
  });

  it("never displays another student's cached dashboard after an account change", async () => {
    const client = new QueryClient({
      defaultOptions: { queries: { retry: false, staleTime: Infinity } },
    });
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );
    const { result, rerender } = renderHook(() => useStudentDashboard(), { wrapper });
    await waitFor(() => expect(result.current.data?.profile?.id).toBe("student-a"));
    state.userId = "student-b";
    rerender();
    expect(result.current.data?.profile?.id).not.toBe("student-a");
    await waitFor(() => expect(result.current.data?.profile?.id).toBe("student-b"));
  });

  it("keeps saved property ids separate for each student", async () => {
    const client = new QueryClient({
      defaultOptions: { queries: { retry: false, staleTime: Infinity } },
    });
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );
    const { result, rerender } = renderHook(() => useSavedProperties(), { wrapper });
    await waitFor(() => expect(result.current.savedIds).toEqual(["home-for-student-a"]));
    state.userId = "student-b";
    rerender();
    expect(result.current.savedIds).not.toContain("home-for-student-a");
    await waitFor(() => expect(result.current.savedIds).toEqual(["home-for-student-b"]));
  });
});
