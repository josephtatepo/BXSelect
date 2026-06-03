import { Link, useLocation } from "wouter";
import { ShieldCheck, Users, LogIn, LogOut, LayoutDashboard } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import {
  useGetCurrentUser,
  useLogout,
  getGetCurrentUserQueryKey,
} from "@workspace/api-client-react";
import logoUrl from "@/assets/bxselect-logo.png";

export function Navbar() {
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const { data: user } = useGetCurrentUser({
    query: { retry: false, queryKey: getGetCurrentUserQueryKey() },
  });
  const logout = useLogout();

  const handleLogout = () => {
    logout.mutate(undefined, {
      onSettled: () => {
        queryClient.removeQueries({ queryKey: getGetCurrentUserQueryKey() });
        setLocation("/");
      },
    });
  };

  const linkClass =
    "text-sm font-medium text-muted-foreground transition-colors hover:text-foreground flex items-center gap-2";

  return (
    <nav className="sticky top-0 z-50 w-full border-b border-border/50 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container flex h-16 items-center">
        <Link href="/" className="flex items-center transition-opacity hover:opacity-80" aria-label="BXSelect home">
          <img src={logoUrl} alt="BXSelect" className="h-9 w-auto" />
        </Link>
        <div className="ml-auto flex items-center space-x-6">
          <Link href="/" className={linkClass}>
            Home
          </Link>
          <Link href="/roster" className={linkClass}>
            <Users className="h-4 w-4" />
            Roster
          </Link>

          {user?.isAdmin && (
            <Link href="/admin" className={linkClass}>
              <ShieldCheck className="h-4 w-4" />
              Admin
            </Link>
          )}

          {user ? (
            <>
              <Link href="/dashboard" className={linkClass}>
                <LayoutDashboard className="h-4 w-4" />
                Dashboard
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                disabled={logout.isPending}
                className={linkClass}
              >
                <LogOut className="h-4 w-4" />
                {logout.isPending ? "Signing out..." : "Sign Out"}
              </button>
            </>
          ) : (
            <Link href="/login" className={linkClass}>
              <LogIn className="h-4 w-4" />
              Sign In
            </Link>
          )}
        </div>
      </div>
    </nav>
  );
}
