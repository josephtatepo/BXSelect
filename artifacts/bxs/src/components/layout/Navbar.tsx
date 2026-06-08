import { useState } from "react";
import { Link, useLocation } from "wouter";
import { ShieldCheck, Users, LogIn, LogOut, LayoutDashboard, Home, Menu, BookOpen } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import {
  useGetCurrentUser,
  useLogout,
  useGetAdminSummary,
  getGetCurrentUserQueryKey,
  getGetAdminSummaryQueryKey,
} from "@workspace/api-client-react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { InstallPWA } from "./InstallPWA";
import { ThemeToggle } from "./ThemeToggle";
import logoUrl from "@/assets/bxselect-logo.png";

export function Navbar() {
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const [menuOpen, setMenuOpen] = useState(false);
  const { data: user } = useGetCurrentUser({
    query: { retry: false, queryKey: getGetCurrentUserQueryKey() },
  });
  const { data: summary } = useGetAdminSummary({
    query: {
      enabled: !!user?.isAdmin,
      retry: false,
      queryKey: getGetAdminSummaryQueryKey(),
    },
  });
  const logout = useLogout();

  const pendingCount = summary?.pendingPlayerCount ?? 0;

  const handleLogout = () => {
    setMenuOpen(false);
    logout.mutate(undefined, {
      onSettled: () => {
        queryClient.removeQueries({ queryKey: getGetCurrentUserQueryKey() });
        setLocation("/");
      },
    });
  };

  const linkClass =
    "text-sm font-medium text-muted-foreground transition-colors hover:text-foreground flex items-center gap-2";
  const mobileLinkClass =
    "text-base font-medium text-foreground/90 transition-colors hover:text-primary flex items-center gap-3 py-3 border-b border-border/40";

  const AdminLink = ({ mobile = false }: { mobile?: boolean }) => (
    <Link href="/admin" className={mobile ? mobileLinkClass : linkClass}>
      <ShieldCheck className={mobile ? "h-5 w-5" : "h-4 w-4"} />
      Admin
      {pendingCount > 0 && (
        <span className="ml-0.5 inline-flex items-center justify-center h-4 min-w-4 px-1 rounded-full bg-primary text-primary-foreground text-[10px] font-bold font-mono leading-none">
          {pendingCount > 99 ? "99+" : pendingCount}
        </span>
      )}
    </Link>
  );

  const links = (
    <>
      <Link href="/" className={linkClass}>
        Home
      </Link>
      <Link href="/roster" className={linkClass}>
        <Users className="h-4 w-4" />
        Roster
      </Link>
      <Link href="/blueprint" className={linkClass}>
        <BookOpen className="h-4 w-4" />
        Blueprint
      </Link>

      {user?.isAdmin && <AdminLink />}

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
    </>
  );

  return (
    <nav className="sticky top-0 z-50 w-full border-b border-border/50 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container flex h-16 items-center">
        <Link href="/" className="flex items-center transition-opacity hover:opacity-80" aria-label="BXSelect home">
          <img src={logoUrl} alt="BXSelect" className="h-9 w-auto" />
        </Link>

        {/* Desktop nav */}
        <div className="ml-auto hidden items-center space-x-6 md:flex">
          {links}
          <InstallPWA />
          <ThemeToggle />
        </div>

        {/* Mobile nav */}
        <div className="ml-auto flex items-center gap-1 md:hidden">
          <ThemeToggle />
          <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
            <SheetTrigger
              className="flex h-11 w-11 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              aria-label="Open menu"
            >
              <Menu className="h-6 w-6" />
            </SheetTrigger>
            <SheetContent side="right" className="w-[80vw] max-w-xs bg-background">
              <SheetHeader>
                <SheetTitle className="font-display uppercase tracking-tight text-xl text-left">
                  Menu
                </SheetTitle>
              </SheetHeader>
              <nav className="mt-4 flex flex-col" onClick={() => setMenuOpen(false)}>
                <Link href="/" className={mobileLinkClass}>
                  <Home className="h-5 w-5" />
                  Home
                </Link>
                <Link href="/roster" className={mobileLinkClass}>
                  <Users className="h-5 w-5" />
                  Roster
                </Link>
                <Link href="/blueprint" className={mobileLinkClass}>
                  <BookOpen className="h-5 w-5" />
                  Blueprint
                </Link>

                {user?.isAdmin && <AdminLink mobile />}

                {user ? (
                  <>
                    <Link href="/dashboard" className={mobileLinkClass}>
                      <LayoutDashboard className="h-5 w-5" />
                      Dashboard
                    </Link>
                    <button
                      type="button"
                      onClick={handleLogout}
                      disabled={logout.isPending}
                      className={`${mobileLinkClass} text-left`}
                    >
                      <LogOut className="h-5 w-5" />
                      {logout.isPending ? "Signing out..." : "Sign Out"}
                    </button>
                  </>
                ) : (
                  <Link href="/login" className={mobileLinkClass}>
                    <LogIn className="h-5 w-5" />
                    Sign In
                  </Link>
                )}
                <div className="pt-4">
                  <InstallPWA />
                </div>
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </nav>
  );
}
