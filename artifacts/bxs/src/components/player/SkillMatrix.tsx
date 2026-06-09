import { useState } from "react";
import { useGetPlayerMetrics, getGetPlayerMetricsQueryKey } from "@workspace/api-client-react";
import { Radar, RadarChart, PolarGrid, PolarAngleAxis, ResponsiveContainer, Tooltip } from "recharts";
import { Skeleton } from "@/components/ui/skeleton";
import { Lock } from "lucide-react";
import { RequestAccessDialog } from "./RequestAccessDialog";

type Lang = "en" | "fr";

type MetricKey =
  | "weakHandFinishing"
  | "ballHandlingPressure"
  | "assistToTurnoverRatio"
  | "catchAndShootEfficiency"
  | "helpSideRotation"
  | "offBallSpacing"
  | "basketballIQ"
  | "structuralGrit";

type SkillDef = {
  key: MetricKey;
  short: { en: string; fr: string };
  full: { en: string; fr: string };
};

const SKILLS: SkillDef[] = [
  {
    key: "weakHandFinishing",
    short: { en: "Weak Hand", fr: "Main Faible" },
    full: { en: "Weak-Hand Finishing", fr: "Finition Main Faible" },
  },
  {
    key: "ballHandlingPressure",
    short: { en: "Ball Handling", fr: "Dribble" },
    full: { en: "Ball-Handling Pressure Tolerance", fr: "Tolérance à la Pression de Balle" },
  },
  {
    key: "assistToTurnoverRatio",
    short: { en: "A/T Ratio", fr: "Ratio P/B" },
    full: { en: "Assist-to-Turnover Ratio", fr: "Ratio Passes Décisives / Pertes de Balle" },
  },
  {
    key: "catchAndShootEfficiency",
    short: { en: "C&S Efficiency", fr: "Catch & Shoot" },
    full: { en: "Catch-and-Shoot Efficiency", fr: "Efficacité en Catch-and-Shoot" },
  },
  {
    key: "helpSideRotation",
    short: { en: "Help Rotation", fr: "Rotation Aide" },
    full: { en: "Help-Side Rotation Discipline", fr: "Discipline de Rotation Côté Aide" },
  },
  {
    key: "offBallSpacing",
    short: { en: "Off-Ball Space", fr: "Spacing" },
    full: { en: "Off-Ball Court Spacing", fr: "Espacement sur le Terrain Sans Ballon" },
  },
  {
    key: "basketballIQ",
    short: { en: "IQ", fr: "QI" },
    full: { en: "Situational Basketball IQ", fr: "QI Basket Situationnel" },
  },
  {
    key: "structuralGrit",
    short: { en: "Grit", fr: "Ténacité" },
    full: { en: "Structural Grit & Resilience", fr: "Détermination & Résilience Structurelle" },
  },
];

const COPY = {
  en: "These eight parameters form the BXSelect Skill Matrix — the technical and tactical vectors certified coaches use to evaluate a player's complete game, beyond raw box-score stats.",
  fr: "Ces huit paramètres composent la Matrice des Compétences BXSelect — les vecteurs techniques et tactiques utilisés par les coachs certifiés pour évaluer le jeu complet d'un joueur, au-delà des simples statistiques.",
};

export default function SkillMatrix({ playerId, playerAlias }: { playerId: number; playerAlias?: string }) {
  const [lang, setLang] = useState<Lang>("en");
  const [dialogOpen, setDialogOpen] = useState(false);
  const { data: metrics, isLoading, error } = useGetPlayerMetrics(playerId, {
    query: { enabled: !!playerId, queryKey: getGetPlayerMetricsQueryKey(playerId), retry: false },
  });

  if (isLoading) {
    return <Skeleton className="w-full aspect-square rounded-full opacity-20" />;
  }

  if (error || !metrics) {
    return <div className="text-muted-foreground text-sm text-center py-10">No metrics available</div>;
  }

  const isPreview = metrics.preview === true;

  const data = SKILLS.map((s) => ({
    subject: s.short[lang],
    A: metrics[s.key] as number,
    fullMark: 100,
  }));

  return (
    <div lang={lang}>
      <div className="flex justify-end mb-2">
        <div
          role="group"
          aria-label={lang === "en" ? "Select language" : "Choisir la langue"}
          className="inline-flex items-center rounded-full border border-border bg-background p-0.5"
        >
          {(["en", "fr"] as const).map((l) => (
            <button
              key={l}
              type="button"
              onClick={() => setLang(l)}
              aria-pressed={lang === l}
              className={`px-3 py-1 text-[11px] font-bold uppercase tracking-widest rounded-full transition-colors ${
                lang === l
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {l === "en" ? "EN" : "FR"}
            </button>
          ))}
        </div>
      </div>

      <div className="relative w-full aspect-square">
        <div className={isPreview ? "w-full h-full blur-[6px] opacity-60 select-none pointer-events-none" : "w-full h-full"}>
          <ResponsiveContainer width="100%" height="100%">
            <RadarChart cx="50%" cy="50%" outerRadius="70%" data={data}>
              <PolarGrid stroke="hsl(var(--border))" strokeDasharray="3 3" />
              <PolarAngleAxis
                dataKey="subject"
                tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 10, fontFamily: 'var(--font-display)', fontWeight: 600 }}
              />
              <Radar
                name="Scout Eval"
                dataKey="A"
                stroke="hsl(var(--primary))"
                strokeWidth={2}
                fill="hsl(var(--primary))"
                fillOpacity={0.3}
              />
              {!isPreview && (
                <Tooltip
                  contentStyle={{ backgroundColor: 'hsl(var(--popover))', borderColor: 'hsl(var(--border))', borderRadius: '8px' }}
                  itemStyle={{ color: 'hsl(var(--primary))', fontWeight: 'bold' }}
                />
              )}
            </RadarChart>
          </ResponsiveContainer>
        </div>

        {isPreview && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-center px-4">
            <div className="flex h-11 w-11 items-center justify-center rounded-full border border-primary/30 bg-background/80 backdrop-blur-sm">
              <Lock className="h-5 w-5 text-primary" />
            </div>
            <p className="text-sm font-medium text-foreground max-w-[15rem]">
              {lang === "en"
                ? "You're seeing the silhouette. Verified scouts unlock the exact scores."
                : "Vous voyez la silhouette. Les scouts vérifiés débloquent les scores exacts."}
            </p>
            <button
              type="button"
              onClick={() => setDialogOpen(true)}
              className="inline-flex items-center rounded-full bg-primary px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-primary-foreground hover:opacity-90 transition-opacity"
            >
              {lang === "en" ? "Unlock full matrix" : "Débloquer la matrice"}
            </button>
          </div>
        )}
      </div>

      <div className="mt-6 border-t border-border pt-5">
        <h3 className="font-display text-xs font-bold uppercase tracking-widest text-foreground mb-3">
          {lang === "en" ? "Legend — The 8 Parameters" : "Légende — Les 8 Paramètres"}
        </h3>
        <ol className="space-y-2">
          {SKILLS.map((s, i) => (
            <li key={s.key} className="flex gap-3 text-xs leading-relaxed">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded bg-primary/15 font-display text-[11px] font-bold text-primary">
                {i + 1}
              </span>
              <span>
                <span className="font-semibold text-foreground">{s.full.en}</span>
                <span className="text-muted-foreground"> · {s.full.fr}</span>
              </span>
            </li>
          ))}
        </ol>
        <p className="mt-4 text-xs leading-relaxed text-muted-foreground">{COPY[lang]}</p>
      </div>

      <RequestAccessDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        playerId={playerId}
        playerAlias={playerAlias ?? "this player"}
      />
    </div>
  );
}
