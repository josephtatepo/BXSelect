import { useEffect } from "react";
import { Link, useLocation } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import {
  useGetCurrentUser,
  useLogout,
  getGetCurrentUserQueryKey,
  useListMyPlayers,
  getListMyPlayersQueryKey,
} from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { LogOut, LayoutDashboard, UserPlus, ArrowRight } from "lucide-react";

function statusStyles(status: string) {
  switch (status) {
    case "active":
      return "text-green-500 border-green-500/30";
    case "pending":
      return "text-amber-500 border-amber-500/30";
    default:
      return "text-muted-foreground border-border";
  }
}

export default function Dashboard() {
  const [, setLocation] = useLocation();
  const { data: user, isLoading, isError } = useGetCurrentUser({
    query: { retry: false, queryKey: getGetCurrentUserQueryKey() },
  });
  const { data: myPlayers, isLoading: playersLoading } = useListMyPlayers({
    query: { retry: false, enabled: !!user, queryKey: getListMyPlayersQueryKey() },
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
    <div className="min-h-[80vh] p-4 py-12">
      <div className="w-full max-w-3xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-8 duration-700">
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
              Submit a prospect profile for your athlete. Our staff reviews each submission before it
              appears on the public discovery roster.
            </p>
          </CardContent>
        </Card>

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display uppercase tracking-tight text-2xl font-bold text-foreground">My Prospects</h2>
            <Link href="/players/new">
              <Button className="font-display uppercase tracking-widest gap-2">
                <UserPlus className="h-4 w-4" /> New Profile
              </Button>
            </Link>
          </div>

          {playersLoading ? (
            <div className="grid gap-4 sm:grid-cols-2">
              {[1, 2].map(i => <Skeleton key={i} className="h-32 rounded-xl" />)}
            </div>
          ) : !myPlayers || myPlayers.length === 0 ? (
            <div className="text-center py-12 border border-dashed border-border rounded-xl bg-card/50">
              <p className="text-muted-foreground mb-4">You haven't submitted any prospects yet.</p>
              <Link href="/players/new">
                <Button variant="outline" className="font-display uppercase tracking-widest gap-2">
                  <UserPlus className="h-4 w-4" /> Create Your First Profile
                </Button>
              </Link>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {myPlayers.map(player => (
                <Card key={player.id} className="bg-card border-card-border group hover:border-primary/40 transition-colors">
                  <CardHeader className="pb-2 flex flex-row items-start justify-between gap-2">
                    <div className="min-w-0">
                      <CardTitle className="font-display uppercase tracking-tight text-xl truncate">{player.alias}</CardTitle>
                      <div className="text-sm text-muted-foreground truncate">{player.position} · {player.ageGroup}</div>
                    </div>
                    <Badge variant="outline" className={`uppercase text-[10px] shrink-0 ${statusStyles(player.status)}`}>
                      {player.status}
                    </Badge>
                  </CardHeader>
                  <CardContent className="pt-2 flex items-center justify-between">
                    <div className="text-xs text-muted-foreground font-mono">
                      OVR {player.overallRating > 0 ? player.overallRating : "—"} · Class {player.graduationYear}
                    </div>
                    {player.status === "active" && (
                      <Link href={`/players/${player.id}`} className="inline-flex items-center text-xs font-bold text-primary uppercase tracking-wider">
                        View <ArrowRight className="ml-1 h-3 w-3 transition-transform group-hover:translate-x-1" />
                      </Link>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
