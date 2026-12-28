import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { useManagementRoles } from "@/hooks/use-management-roles";
import { useAuth } from "@/lib/auth-context";
import { getLandlordDashboardAction } from "@/lib/dashboard-access";
import { registerLandlordAccount } from "@/lib/account.functions";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu";
export function DashboardLinks() {
  const { data: roles = [], isPending, isError } = useManagementRoles();
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const enableLandlordAccess = useServerFn(registerLandlordAccount);
  const [settingUp, setSettingUp] = useState(false);
  const landlordAction = getLandlordDashboardAction(roles);

  const handleEnableLandlordAccess = async () => {
    if (!user || settingUp) return;
    setSettingUp(true);
    try {
      await enableLandlordAccess();
      await queryClient.invalidateQueries({ queryKey: ["my-roles", user.id] });
      await navigate({ to: "/landlord-dashboard" });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Landlord access could not be enabled.");
    } finally {
      setSettingUp(false);
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" className="rounded-full">
          Switch dashboard
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem asChild>
          <Link to="/dashboard">Tenant dashboard</Link>
        </DropdownMenuItem>
        {landlordAction === "open" && (
          <DropdownMenuItem asChild>
            <Link to="/landlord-dashboard">Landlord dashboard</Link>
          </DropdownMenuItem>
        )}
        {!isPending && !isError && landlordAction === "enable" && (
          <DropdownMenuItem
            disabled={settingUp}
            onSelect={(event) => {
              event.preventDefault();
              void handleEnableLandlordAccess();
            }}
          >
            {settingUp ? "Setting up landlord access…" : "Enable landlord access"}
          </DropdownMenuItem>
        )}
        {isPending && <DropdownMenuItem disabled>Checking dashboard access…</DropdownMenuItem>}
        {isError && <DropdownMenuItem disabled>Dashboard access unavailable</DropdownMenuItem>}
        {roles.includes("admin") && (
          <DropdownMenuItem asChild>
            <Link to="/admin-dashboard">Admin dashboard</Link>
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
