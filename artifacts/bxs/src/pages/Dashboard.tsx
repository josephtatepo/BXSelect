import { useEffect } from "react";
import { useLocation } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import { useGetCurrentUser, useLogout, getGetCurrentUserQueryKey } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { LogOut, LayoutDashboard } from "lucide-react";

export default function Dashboard() {
  const [, setLocation] = useLocation();
  const { data: user, isLoading, isError } = useGetCurrentUser({
    query: { retry: false, queryKey: getGetCurrentUserQueryKey() },
  });
  const logout = useLogout();
  const queryClient = useQueryClient();

  useEffect(() => {
    if (isError) {
      setLocation("/login");
    }
  }, [isError, setLocation]);

  const handleLogout = () => {
    logout.mutate(undefined, {
      onSettled: () => {
        queryClient.removeQueries({ queryKey: getGetCurrentUserQueryKey() });
        setLocation("/login");
      },
    });
  };

  if (isLoading) {
    return (
      <div className="min-h-[80vh] flex items-center justify-center p-4">
        <Card className="w-full max-w-2xl bg-card border-card-border">
          <CardContent className="p-8 space-y-4">
            <Skeleton className="h-10 w-1/2" />
            <Skeleton className="h-5 w-2/3" />
            <Skeleton className="h-32 w-full" />
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!user) return null;

  return (
    <div className="min-h-[80vh] flex items-center justify-center p-4 py-12">
      <div className="w-full max-w-2xl space-y-8 animate-in fade-in slide-in-from-bottom-8 duration-700">
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 text-primary">
              <LayoutDashboard className="h-5 w-5" />
              <span className="text-xs uppercase tracking-widest font-bold">Dashboard</span>
            </div>
            <h1 className="text-3xl md:text-4xl font-display font-black uppercase tracking-tight text-foreground">
              Welcome back
            </h1>
          </div>
          <Button
            variant="outline"
            onClick={handleLogout}
            disabled={logout.isPending}
            className="font-display uppercase tracking-widest gap-2"
          >
            <LogOut className="h-4 w-4" />
            {logout.isPending ? "Signing out..." : "Log out"}
          </Button>
        </div>

        <Card className="bg-card border-card-border shadow-2xl relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-primary/50 via-primary to-primary/50" />
          <CardContent className="p-6 md:p-8 space-y-4">
            <p className="text-muted-foreground">
              You are signed in as{" "}
              <span className="font-bold text-foreground">{user.email}</span>.
            </p>
            <p className="text-sm text-muted-foreground">
              This is your secure area. Role-based features and personalized scouting tools will
              appear here as the BXSelect ecosystem expands.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
