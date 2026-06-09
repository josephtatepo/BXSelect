import { useState } from "react";
import { useGetPlayerMetrics, getGetPlayerMetricsQueryKey } from "@workspace/api-client-react";
import { Radar, RadarChart, PolarGrid, PolarAngleAxis, ResponsiveContainer } from "recharts";
import { Skeleton } from "@/components/ui/skeleton";
import { ShieldCheck } from "lucide-react";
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

const TEASER_VALUES: Record<MetricKey, number> = {
  weakHandFinishing: 72,
  ballHandlingPressure: 65,
  assistToTurnoverRatio: 81,
  catchAndShootEfficiency: 58,
  helpSideRotation: 74,
  offBallSpacing: 69,
  basketballIQ: 88,
  structuralGrit: 77,
};

function SkillMatrixTeaser({ playerId, playerAlias }: { playerId: number; playerAlias?: string }) {
  const [dialogOpen, setDialogOpen] = useState(false);

  const teaserData = SKILLS.map((s) => ({
    subject: s.short.en,
    A: TEASER_VALUES[s.key],
    fullMark: 100,
  }));

  return (
    <div className="relative">
      {/* Blurred radar underneath */}
      <div className="blur-[6px] opacity-40 pointer-events-none select-none" aria-hidden>
        <div className="w-full aspect-square">
          <ResponsiveContainer width="100%" height="100%">
            <RadarChart cx="50%" cy="50%" outerRadius="70%" data={teaserData}>
              <PolarGrid stroke="hsl(var(--border))" strokeDasharray="3 3" />
              <PolarAngleAxis
                dataKey="subject"
                tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 10 }}
              />
              <Radar
                name="Preview"
                dataKey="A"
                stroke="hsl(var(--primary))"
                strokeWidth={2}
                fill="hsl(var(--primary))"
                fillOpacity={0.35}
              />
            </RadarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Overlay CTA */}
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center gap-4 px-4">
        <div className="flex items-center justify-center w-12 h-12 rounded-full bg-primary/10 border border-primary/20">
          <ShieldCheck className="h-6 w-6 text-primary" />
        </div>
        <div className="space-y-1">
          <p className="font-display text-sm font-bold uppercase tracking-widest text-foreground">
            Scout Access Required
          </p>
          <p className="text-xs text-muted-foreground max-w-[15rem]">
            Full skill matrix is reserved for verified coaches, trainers, and agents.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setDialogOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-[11px] font-bold uppercase tracking-widest text-primary-foreground transition-opacity hover:opacity-90"
        >
          Request Scout Access
        </button>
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

export default function SkillMatrix({ playerId, playerAlias }: { playerId: number; playerAlias?: string }) {
  const [lang, setLang] = useState<Lang>("en");
  const { data: metrics, isLoading, error } = useGetPlayerMetrics(playerId, {
    query: { enabled: !!playerId, queryKey: getGetPlayerMetricsQueryKey(playerId), retry: false },
  });

  if (isLoading) {
    return <Skeleton className="w-full aspect-square rounded-full opacity-20" />;
  }

  if (error?.status === 403) {
    return <SkillMatrixTeaser playerId={playerId} playerAlias={playerAlias} />;
  }

  if (!metrics) {
    return <div className="text-muted-foreground text-sm text-center py-10">No metrics available</div>;
  }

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

      <div className="w-full aspect-square">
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
          </RadarChart>
        </ResponsiveContainer>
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
    </div>
  );
}
