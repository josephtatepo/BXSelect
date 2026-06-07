import { useListPlayers } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Link } from "wouter";
import { Skeleton } from "@/components/ui/skeleton";
import { resolvePlayerPhoto, initialsAvatar } from "@/lib/photo";

export default function Roster() {
  const { data: players, isLoading, error } = useListPlayers();

  if (isLoading) {
    return (
      <div className="space-y-8 animate-in fade-in duration-500">
        <div className="space-y-2">
          <Skeleton className="h-10 w-48" />
          <Skeleton className="h-4 w-96" />
        </div>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <Card key={i} className="bg-card border-card-border overflow-hidden rounded-xl">
              <Skeleton className="h-48 w-full rounded-none" />
              <CardContent className="p-6">
                <Skeleton className="h-6 w-3/4 mb-4" />
                <div className="space-y-2">
                  <Skeleton className="h-4 w-1/2" />
                  <Skeleton className="h-4 w-full" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-20 text-destructive">
        <p className="font-display text-xl">Failed to load roster data.</p>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="space-y-2">
        <h1 className="text-4xl font-display font-bold uppercase tracking-tight text-foreground">Discovery Roster</h1>
        <p className="text-muted-foreground text-sm font-medium uppercase tracking-wider">Elite Prospects / Combine Verified</p>
      </div>

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {players?.map((player) => (
          <Link key={player.id} href={`/players/${player.id}`} className="group block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-xl">
            <Card className="h-full bg-card/60 border border-primary transition-all duration-300 hover:border-primary/70 hover:shadow-[0_0_20px_-5px_hsl(var(--primary)_/_0.3)]">
              <div className="relative aspect-[4/3] overflow-hidden bg-muted">
                <div className="absolute inset-0 bg-gradient-to-t from-background/80 to-transparent z-10" />
                <img 
                  src={resolvePlayerPhoto(player.avatarUrl, player.alias, 400)}
                  alt={player.alias}
                  className="object-cover object-top w-full h-full transition-transform duration-500 group-hover:scale-105"
                  loading="lazy"
                  onError={e => {
                    const fallback = initialsAvatar(player.alias, 400);
                    if (e.currentTarget.src !== fallback) e.currentTarget.src = fallback;
                  }}
                />
                <div className="absolute bottom-4 left-4 z-20 flex gap-2">
                  <Badge variant="secondary" className="font-display bg-background/80 backdrop-blur-sm border-white/10 text-white rounded-sm px-2 py-0.5">{player.position}</Badge>
                  <Badge className="font-display bg-primary text-primary-foreground rounded-sm px-2 py-0.5">{player.overallRating > 0 ? player.overallRating : "Unrated"}</Badge>
                </div>
              </div>
              <CardContent className="p-5">
                <h3 className="font-display text-xl font-bold text-foreground mb-1 group-hover:text-primary transition-colors">{player.alias}</h3>
                <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm text-muted-foreground mt-4">
                  <div className="flex flex-col">
                    <span className="text-[10px] uppercase tracking-wider text-muted-foreground/70">Class</span>
                    <span className="font-mono font-medium text-foreground">{player.graduationYear}</span>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-[10px] uppercase tracking-wider text-muted-foreground/70">Measurables</span>
                    <span className="font-mono font-medium text-foreground">{player.heightCm}cm / {player.weightKg}kg</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
