import { useListPlayerSeasons, getListPlayerSeasonsQueryKey } from "@workspace/api-client-react";
import { Calendar, MapPin, Trophy, Hash } from "lucide-react";

interface Props {
  playerId: number;
}

export default function SeasonHistory({ playerId }: Props) {
  const { data: seasons, isLoading } = useListPlayerSeasons(playerId, {
    query: { enabled: !!playerId, queryKey: getListPlayerSeasonsQueryKey(playerId) },
  });

  if (isLoading) {
    return (
      <div className="space-y-4">
        {[0, 1].map((i) => (
          <div key={i} className="h-32 rounded-xl bg-muted/30 animate-pulse" />
        ))}
      </div>
    );
  }

  if (!seasons || seasons.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center text-muted-foreground gap-3">
        <Calendar className="h-10 w-10 opacity-30" />
        <p className="font-display uppercase tracking-wider text-sm">No season history yet</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {seasons.map((season) => (
        <div
          key={season.id}
          className="rounded-xl border border-border/60 bg-background/40 overflow-hidden"
        >
          <div className="flex items-center justify-between px-5 py-3 bg-muted/20 border-b border-border/40">
            <div className="flex items-center gap-3">
              <span className="font-display text-lg font-bold text-foreground uppercase tracking-wide">
                {season.year} Season
              </span>
            </div>
            {season.matchesPlayed != null && (
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Hash className="h-3.5 w-3.5" />
                <span className="font-mono">{season.matchesPlayed}</span>
                <span>games</span>
              </div>
            )}
          </div>

          {season.tournaments.length === 0 ? (
            <div className="px-5 py-4 text-xs text-muted-foreground italic">
              No tournament entries for this season.
            </div>
          ) : (
            <div className="divide-y divide-border/30">
              {season.tournaments.map((t) => (
                <div key={t.id} className="flex items-start justify-between px-5 py-3 gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <Trophy className="h-3.5 w-3.5 shrink-0 text-primary/70" />
                      <span className="font-medium text-sm text-foreground truncate">{t.name}</span>
                    </div>
                    {t.location && (
                      <div className="flex items-center gap-1.5 mt-1 text-xs text-muted-foreground ml-5">
                        <MapPin className="h-3 w-3 shrink-0" />
                        {t.location}
                      </div>
                    )}
                  </div>
                  {t.result && (
                    <span className="shrink-0 rounded-full border border-primary/30 bg-primary/10 px-2.5 py-0.5 text-[11px] font-display font-bold uppercase tracking-wider text-primary">
                      {t.result}
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
