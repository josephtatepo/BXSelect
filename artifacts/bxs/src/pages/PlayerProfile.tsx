import { useState } from "react";
import { useParams } from "wouter";
import {
  useGetPlayer,
  getGetPlayerQueryKey,
  useGetCurrentUser,
  getGetCurrentUserQueryKey,
  useListMyPlayers,
  getListMyPlayersQueryKey,
} from "@workspace/api-client-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { MapPin, Ruler, TrendingUp, Link as LinkIcon, Check, Film, CalendarDays, Pencil } from "lucide-react";
import SkillMatrix from "@/components/player/SkillMatrix";
import FilmRoom from "@/components/player/FilmRoom";
import SeasonHistory from "@/components/player/SeasonHistory";
import { PlayerEditDialog } from "@/components/player/PlayerEditDialog";
import { resolvePlayerPhoto, initialsAvatar } from "@/lib/photo";

type RightTab = "film" | "history";

export default function PlayerProfile() {
  const params = useParams();
  const id = params.id ? parseInt(params.id, 10) : 0;
  const [copied, setCopied] = useState(false);
  const [rightTab, setRightTab] = useState<RightTab>("film");
  const [editOpen, setEditOpen] = useState(false);

  const { data: player, isLoading, error } = useGetPlayer(id, {
    query: { enabled: !!id, queryKey: getGetPlayerQueryKey(id) },
  });

  const { data: currentUser } = useGetCurrentUser({
    query: { retry: false, queryKey: getGetCurrentUserQueryKey() },
  });

  const { data: myPlayers } = useListMyPlayers({
    query: {
      enabled: !!currentUser && !currentUser.isAdmin,
      queryKey: getListMyPlayersQueryKey(),
    },
  });

  const isAdmin = currentUser?.isAdmin ?? false;
  const isOwner = !isAdmin && (myPlayers?.some((p) => p.id === id) ?? false);
  const canEdit = isAdmin || isOwner;

  const handleCopyLink = () => {
    navigator.clipboard.writeText(window.location.href).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  if (isLoading) {
    return (
      <div className="space-y-8 animate-in fade-in duration-500">
        <Skeleton className="h-64 w-full rounded-2xl" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <Skeleton className="h-96 rounded-xl" />
          <Skeleton className="h-96 md:col-span-2 rounded-xl" />
        </div>
      </div>
    );
  }

  if (error || !player) {
    return (
      <div className="text-center py-20 text-destructive font-display text-xl">
        Profile not found.
      </div>
    );
  }

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case "active":
        return "bg-green-500/10 text-green-500 border-green-500/20";
      case "pending":
        return "bg-amber-500/10 text-amber-500 border-amber-500/20";
      default:
        return "bg-gray-500/10 text-gray-400 border-gray-500/20";
    }
  };

  return (
    <div className="space-y-8 pb-12 animate-in fade-in duration-500">
      {/* Header Profile Section */}
      <div className="relative overflow-hidden rounded-2xl bg-card border border-card-border p-8 md:p-12">
        <div className="absolute top-0 right-0 p-8 opacity-5 pointer-events-none">
          <span className="font-display text-9xl font-bold">{player.position}</span>
        </div>

        <div className="relative z-10 flex flex-col md:flex-row gap-8 items-start md:items-center">
          <div className="h-32 w-32 md:h-48 md:w-48 shrink-0 rounded-xl overflow-hidden border-2 border-primary/20 bg-muted">
            <img
              src={resolvePlayerPhoto(player.avatarUrl, player.alias, 400)}
              alt={player.alias}
              className="h-full w-full object-cover object-top"
              onError={e => {
                const fallback = initialsAvatar(player.alias, 400);
                if (e.currentTarget.src !== fallback) e.currentTarget.src = fallback;
              }}
            />
          </div>

          <div className="flex-1 space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <Badge
                variant="outline"
                className={`uppercase tracking-wider text-[10px] font-bold ${getStatusColor(player.status)}`}
              >
                {player.status}
              </Badge>
              {player.location && (
                <div className="flex items-center text-xs text-muted-foreground">
                  <MapPin className="h-3 w-3 mr-1" />
                  {player.location}
                </div>
              )}
              <div className="flex items-center gap-2 ml-auto md:ml-0">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleCopyLink}
                  className="h-7 px-2.5 gap-1.5 text-[10px] font-display uppercase tracking-widest"
                >
                  {copied ? (
                    <>
                      <Check className="h-3 w-3 text-green-500" />
                      Copied!
                    </>
                  ) : (
                    <>
                      <LinkIcon className="h-3 w-3" />
                      Copy Link
                    </>
                  )}
                </Button>
                {canEdit && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setEditOpen(true)}
                    className="h-7 px-2.5 gap-1.5 text-[10px] font-display uppercase tracking-widest border-primary/40 text-primary hover:bg-primary/10"
                  >
                    <Pencil className="h-3 w-3" />
                    Edit Profile
                  </Button>
                )}
              </div>
            </div>

            <div>
              <h1 className="text-4xl md:text-5xl font-display font-black text-foreground uppercase tracking-tight">
                {player.alias}
              </h1>
              <div className="text-xl text-primary font-display font-medium mt-1">
                {player.overallRating > 0 ? `OVR ${player.overallRating}` : "Unrated"}
              </div>
            </div>

            <p className="text-muted-foreground text-sm max-w-2xl leading-relaxed">
              {player.bio}
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column: Measurables & Skills */}
        <div className="lg:col-span-4 space-y-8">
          <div className="bg-card border border-card-border rounded-2xl p-6">
            <h2 className="font-display text-lg font-bold uppercase tracking-wider text-foreground mb-6 flex items-center border-b border-border pb-4">
              <Ruler className="h-5 w-5 mr-2 text-primary" />
              Anthropometrics
            </h2>
            <div className="grid grid-cols-2 gap-4">
              <StatBox label="Height" value={`${player.heightCm} cm`} />
              <StatBox label="Weight" value={`${player.weightKg} kg`} />
              <StatBox label="Wingspan" value={`${player.wingspanCm} cm`} />
              <StatBox label="Vertical" value={`${player.verticalLeapCm} cm`} />
              <StatBox label="Class" value={player.graduationYear.toString()} className="col-span-2" />
            </div>
          </div>

          <div className="bg-card border border-card-border rounded-2xl p-6">
            <h2 className="font-display text-lg font-bold uppercase tracking-wider text-foreground mb-6 flex items-center border-b border-border pb-4">
              <TrendingUp className="h-5 w-5 mr-2 text-primary" />
              Skill Matrix
            </h2>
            <SkillMatrix playerId={id} playerAlias={player?.alias} />
          </div>
        </div>

        {/* Right Column: Film Room | History tabs */}
        <div className="lg:col-span-8">
          <div className="bg-card border border-card-border rounded-2xl p-6 h-full flex flex-col">
            {/* Tab bar */}
            <div className="flex gap-1 mb-5 border-b border-border pb-4 shrink-0">
              <button
                type="button"
                onClick={() => setRightTab("film")}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-display uppercase tracking-widest transition-colors ${
                  rightTab === "film"
                    ? "bg-primary/10 text-primary border border-primary/30"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Film className="h-3.5 w-3.5" />
                Film Room
              </button>
              <button
                type="button"
                onClick={() => setRightTab("history")}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-display uppercase tracking-widest transition-colors ${
                  rightTab === "history"
                    ? "bg-primary/10 text-primary border border-primary/30"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <CalendarDays className="h-3.5 w-3.5" />
                Season History
              </button>
            </div>

            <div className="flex-1 min-h-0">
              {rightTab === "film" ? (
                <FilmRoom playerId={id} playerAlias={player?.alias} />
              ) : (
                <SeasonHistory playerId={id} />
              )}
            </div>
          </div>
        </div>
      </div>

      {canEdit && (
        <PlayerEditDialog
          player={player}
          open={editOpen}
          onOpenChange={setEditOpen}
        />
      )}
    </div>
  );
}

function StatBox({ label, value, className = "" }: { label: string; value: string | number; className?: string }) {
  return (
    <div className={`p-4 rounded-xl bg-background/50 border border-border/50 ${className}`}>
      <div className="text-[10px] uppercase tracking-wider text-muted-foreground mb-1">{label}</div>
      <div className="font-mono text-lg font-medium text-foreground">{value}</div>
    </div>
  );
}
