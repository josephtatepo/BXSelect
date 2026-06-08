import { useEffect, useState } from "react";
import { Link, useLocation } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import {
  useGetCurrentUser,
  useLogout,
  useUpdateMyRole,
  getGetCurrentUserQueryKey,
  useListMyPlayers,
  getListMyPlayersQueryKey,
  useUpdatePlayer,
  getListPlayersQueryKey,
  getGetPlayerQueryKey,
  MemberRole,
  type AdminPlayer,
} from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { PhotoUpload } from "@/components/player/PhotoUpload";
import { resolvePlayerPhoto, initialsAvatar } from "@/lib/photo";
import { LogOut, LayoutDashboard, UserPlus, ArrowRight, BadgeCheck, ImageIcon, Globe, Lock } from "lucide-react";

function ChangePhotoDialog({ player }: { player: AdminPlayer }) {
  const [open, setOpen] = useState(false);
  const [url, setUrl] = useState(player.avatarUrl ?? "");
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const updatePlayer = useUpdatePlayer();

  useEffect(() => {
    if (open) setUrl(player.avatarUrl ?? "");
  }, [open, player.avatarUrl]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updatePlayer.mutate(
      { id: player.id, data: { avatarUrl: url.trim() || null } },
      {
        onSuccess: () => {
          toast({ title: "Photo updated" });
          queryClient.invalidateQueries({ queryKey: getListMyPlayersQueryKey() });
          queryClient.invalidateQueries({ queryKey: getListPlayersQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetPlayerQueryKey(player.id) });
          setOpen(false);
        },
        onError: () => toast({ title: "Failed to update photo", variant: "destructive" }),
      },
    );
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline" className="font-display uppercase tracking-widest text-[10px] h-8 gap-1">
          <ImageIcon className="h-3 w-3" /> Photo
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[440px] bg-card border-border">
        <DialogHeader>
          <DialogTitle className="font-display uppercase tracking-tight text-2xl">
            Change Photo — {player.alias}
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSave} className="space-y-4 pt-2">
          <PhotoUpload value={url} onChange={setUrl} alias={player.alias} />
          <DialogFooter>
            <Button type="submit" disabled={updatePlayer.isPending} className="font-display uppercase tracking-widest">
              {updatePlayer.isPending ? "Saving..." : "Save Photo"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function VisibilityToggle({ player }: { player: AdminPlayer }) {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const updatePlayer = useUpdatePlayer();

  const handleToggle = (checked: boolean) => {
    updatePlayer.mutate(
      { id: player.id, data: { isPublic: checked } },
      {
        onSuccess: () => {
          toast({
            title: checked
              ? "Profile is now public — visible on the discovery roster"
              : "Profile is now private — hidden from the public roster",
          });
          queryClient.invalidateQueries({ queryKey: getListMyPlayersQueryKey() });
          queryClient.invalidateQueries({ queryKey: getListPlayersQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetPlayerQueryKey(player.id) });
        },
        onError: () =>
          toast({ title: "Failed to update visibility", variant: "destructive" }),
      },
    );
  };

  return (
    <div className="flex items-center gap-2 select-none">
      {player.isPublic ? (
        <Globe className="h-3.5 w-3.5 text-primary shrink-0" />
      ) : (
        <Lock className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
      )}
      <Switch
        checked={player.isPublic}
        onCheckedChange={handleToggle}
        disabled={updatePlayer.isPending}
        aria-label={player.isPublic ? "Make profile private" : "Make profile public"}
        className="data-[state=checked]:bg-primary"
      />
      <span className="text-[10px] uppercase tracking-widest font-bold text-muted-foreground">
        {player.isPublic ? "Public" : "Private"}
      </span>
    </div>
  );
}

const ROLE_OPTIONS: { value: MemberRole; label: string; blurb: string }[] = [
  { value: "parent", label: "Player / Parent", blurb: "Submit and manage your own athlete's profile." },
  { value: "coach", label: "Coach", blurb: "Scout the full prospect pool — skill matrix and film room." },
  { value: "trainer", label: "Trainer", blurb: "Scout the full prospect pool — skill matrix and film room." },
  { value: "agent", label: "Agent / Scout", blurb: "Scout the full prospect pool — skill matrix and film room." },
];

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
  const updateRole = useUpdateMyRole();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  useEffect(() => {
    if (isError) {
      setLocation("/login");
    }
  }, [isError, setLocation]);

  const handleRoleChange = (role: MemberRole) => {
    if (!user || role === user.role) return;
    updateRole.mutate(
      { data: { role } },
      {
        onSuccess: () => {
          toast({ title: "Membership tier updated" });
          queryClient.invalidateQueries({ queryKey: getGetCurrentUserQueryKey() });
        },
        onError: () => {
          toast({ title: "Failed to update membership", variant: "destructive" });
        },
      },
    );
  };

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

        <Card className="bg-card border-card-border">
          <CardHeader className="pb-3">
            <CardTitle className="font-display uppercase tracking-tight text-lg flex items-center gap-2">
              <BadgeCheck className="h-5 w-5 text-primary" />
              Membership Tier
              {user.isScout && (
                <Badge variant="outline" className="uppercase text-[10px] text-primary border-primary/30 ml-1">
                  Scout Access
                </Badge>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Choose how you use BXSelect. Coaches, trainers, and agents unlock the full
              skill matrix and film room for every prospect in the discovery pool.
            </p>
            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
              <Select
                value={user.role}
                onValueChange={(v) => handleRoleChange(v as MemberRole)}
                disabled={updateRole.isPending}
              >
                <SelectTrigger className="w-full sm:w-64">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {ROLE_OPTIONS.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                {ROLE_OPTIONS.find((o) => o.value === user.role)?.blurb}
              </p>
            </div>
          </CardContent>
        </Card>

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display uppercase tracking-tight text-2xl font-bold text-foreground">
              My Prospects
            </h2>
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
                  <CardHeader className="pb-2 flex flex-row items-start gap-3">
                    <div className="h-12 w-12 shrink-0 rounded-md overflow-hidden bg-muted border border-border">
                      <img
                        src={resolvePlayerPhoto(player.avatarUrl, player.alias, 200)}
                        alt={player.alias}
                        className="h-full w-full object-cover object-top"
                        onError={e => {
                          const img = e.currentTarget;
                          const fallback = initialsAvatar(player.alias, 200);
                          if (img.src !== fallback) img.src = fallback;
                        }}
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <CardTitle className="font-display uppercase tracking-tight text-xl truncate">
                        {player.alias}
                      </CardTitle>
                      <div className="text-sm text-muted-foreground truncate">
                        {player.position} · {player.ageGroup}
                      </div>
                    </div>
                    <Badge
                      variant="outline"
                      className={`uppercase text-[10px] shrink-0 ${statusStyles(player.status)}`}
                    >
                      {player.status}
                    </Badge>
                  </CardHeader>
                  <CardContent className="pt-2 space-y-3">
                    <div className="flex items-center justify-between gap-3">
                      <div className="text-xs text-muted-foreground font-mono">
                        OVR {player.overallRating > 0 ? player.overallRating : "—"} · Class {player.graduationYear}
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <ChangePhotoDialog player={player} />
                        {player.status === "active" && (
                          <Link href={`/players/${player.id}`} className="inline-flex items-center text-xs font-bold text-primary uppercase tracking-wider">
                            View <ArrowRight className="ml-1 h-3 w-3 transition-transform group-hover:translate-x-1" />
                          </Link>
                        )}
                      </div>
                    </div>

                    {/* Visibility toggle — only meaningful once a profile is approved */}
                    {player.status === "active" ? (
                      <div className="flex items-center gap-2 pt-1 border-t border-border/50">
                        <VisibilityToggle player={player} />
                        <span className="text-[10px] text-muted-foreground/50 ml-auto">
                          {player.isPublic
                            ? "Visible on discovery roster"
                            : "Hidden from public roster"}
                        </span>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2 pt-1 border-t border-border/50">
                        <Lock className="h-3.5 w-3.5 text-muted-foreground/40 shrink-0" />
                        <span className="text-[10px] text-muted-foreground/40 uppercase tracking-widest">
                          Visibility unlocked after admin approval
                        </span>
                      </div>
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
