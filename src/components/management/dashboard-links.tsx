import { Link } from "@tanstack/react-router";
import { useManagementRoles } from "@/hooks/use-management-roles";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu";
export function DashboardLinks() {
  const { data: roles = [] } = useManagementRoles();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" className="rounded-full">
          Dashboards
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem asChild>
          <Link to="/dashboard">Tenant dashboard</Link>
        </DropdownMenuItem>
        {(roles.includes("landlord") || roles.includes("admin")) && (
          <DropdownMenuItem asChild>
            <Link to="/landlord-dashboard">Landlord dashboard</Link>
          </DropdownMenuItem>
        )}
        {roles.includes("admin") && (
          <DropdownMenuItem asChild>
            <Link to="/admin-dashboard">Admin dashboard</Link>
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
