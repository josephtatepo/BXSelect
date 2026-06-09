import { useState, useMemo } from "react";
import { useListPlayers } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Link } from "wouter";
import { Skeleton } from "@/components/ui/skeleton";
import { Search, SlidersHorizontal } from "lucide-react";
import { resolvePlayerPhoto, initialsAvatar } from "@/lib/photo";

const ALL = "all";

export default function Roster() {
  const { data: players, isLoading, error } = useListPlayers();
  const [search, setSearch] = useState("");
  const [position, setPosition] = useState(ALL);
  const [classYear, setClassYear] = useState(ALL);

  const positions = useMemo(
    () => Array.from(new Set(players?.map(p => p.position) ?? [])).sort(),
    [players],
  );
  const classYears = useMemo(
    () =>
      Array.from(new Set(players?.map(p => p.graduationYear) ?? []))
        .sort((a, b) => a - b)
        .map(String),
    [players],
  );

  const filtered = useMemo(() => {
    if (!players) return [];
    const q = search.trim().toLowerCase();
    return players.filter(p => {
      if (q && !p.alias.toLowerCase().includes(q)) return false;
      if (position !== ALL && p.position !== position) return false;
      if (classYear !== ALL && String(p.graduationYear) !== classYear) return false;
      return true;
    });
  }, [players, search, position, classYear]);

  if (isLoading) {
    return (
      <div className="space-y-8 animate-in fade-in duration-500">
        <div className="space-y-2">
          <Skeleton className="h-10 w-48" />
          <Skeleton className="h-4 w-96" />
        </div>
        <Skeleton className="h-12 w-full rounded-xl" />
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
        <h1 className="text-4xl font-display font-bold uppercase tracking-tight text-foreground">
          Discovery Roster
        </h1>
        <p className="text-muted-foreground text-sm font-medium uppercase tracking-wider">
          Elite Prospects / Combine Verified
        </p>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
          <Input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search by alias..."
            className="pl-9 bg-background"
          />
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <SlidersHorizontal className="h-4 w-4 text-muted-foreground" />
          <Select value={position} onValueChange={setPosition}>
            <SelectTrigger className="w-32 bg-background">
              <SelectValue placeholder="Position" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>All positions</SelectItem>
              {positions.map(pos => (
                <SelectItem key={pos} value={pos}>{pos}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={classYear} onValueChange={setClassYear}>
            <SelectTrigger className="w-28 bg-background">
              <SelectValue placeholder="Class" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>All classes</SelectItem>
              {classYears.map(yr => (
                <SelectItem key={yr} value={yr}>Class {yr}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="text-center py-20 border border-dashed border-border rounded-xl bg-card/30">
          <p className="font-display text-xl text-muted-foreground uppercase tracking-wider">
            No prospects match your filters
          </p>
          <button
            onClick={() => { setSearch(""); setPosition(ALL); setClassYear(ALL); }}
            className="mt-4 text-xs font-bold uppercase tracking-widest text-primary hover:underline"
          >
            Clear filters
          </button>
        </div>
      ) : (
        <>
          <p className="text-xs text-muted-foreground/60 font-mono -mt-4">
            {filtered.length} of {players?.length ?? 0} prospects
          </p>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filtered.map(player => (
              <Link
                key={player.id}
                href={`/players/${player.id}`}
                className="group block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-t-none rounded-b-xl"
              >
                {/* Gradient border: invisible at top → full orange at bottom */}
                <div className="h-full p-px bg-gradient-to-b from-transparent to-primary rounded-t-none rounded-b-xl transition-all duration-300 hover:shadow-[0_0_20px_-5px_hsl(var(--primary)_/_0.4)]">
                <Card className="h-full bg-card/60 overflow-hidden rounded-t-none rounded-b-xl border-0">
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
                      <Badge
                        variant="secondary"
                        className="font-display bg-background/80 backdrop-blur-sm border-border/40 text-foreground rounded-sm px-2 py-0.5"
                      >
                        {player.position}
                      </Badge>
                      <Badge className="font-display bg-primary text-primary-foreground rounded-sm px-2 py-0.5">
                        {player.overallRating > 0 ? player.overallRating : "Unrated"}
                      </Badge>
                    </div>
                  </div>
                  <CardContent className="p-5">
                    <h3 className="font-display text-xl font-bold text-foreground mb-1 group-hover:text-primary transition-colors">
                      {player.alias}
                    </h3>
                    <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm text-muted-foreground mt-4">
                      <div className="flex flex-col">
                        <span className="text-[10px] uppercase tracking-wider text-muted-foreground/70">
                          Class
                        </span>
                        <span className="font-mono font-medium text-foreground">
                          {player.graduationYear}
                        </span>
                      </div>
                      <div className="flex flex-col">
                        <span className="text-[10px] uppercase tracking-wider text-muted-foreground/70">
                          Measurables
                        </span>
                        <span className="font-mono font-medium text-foreground">
                          {player.heightCm}cm / {player.weightKg}kg
                        </span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
                </div>
              </Link>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
