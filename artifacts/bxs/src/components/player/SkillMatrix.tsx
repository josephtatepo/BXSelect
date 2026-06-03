import { useGetPlayerMetrics, getGetPlayerMetricsQueryKey } from "@workspace/api-client-react";
import { Radar, RadarChart, PolarGrid, PolarAngleAxis, ResponsiveContainer, Tooltip } from "recharts";
import { Skeleton } from "@/components/ui/skeleton";
import { Lock } from "lucide-react";
import { Link } from "wouter";

export default function SkillMatrix({ playerId }: { playerId: number }) {
  const { data: metrics, isLoading, error } = useGetPlayerMetrics(playerId, {
    query: { enabled: !!playerId, queryKey: getGetPlayerMetricsQueryKey(playerId), retry: false },
  });

  if (isLoading) {
    return <Skeleton className="w-full aspect-square rounded-full opacity-20" />;
  }

  if (error?.status === 403) {
    return (
      <div className="flex flex-col items-center justify-center text-center py-10 gap-3">
        <Lock className="h-8 w-8 text-muted-foreground/40" />
        <p className="text-muted-foreground text-sm max-w-[16rem]">
          Skill matrix is reserved for verified coaches, trainers, and agents.
        </p>
        <Link href="/dashboard" className="text-xs font-bold uppercase tracking-wider text-primary">
          Upgrade your membership
        </Link>
      </div>
    );
  }

  if (!metrics) {
    return <div className="text-muted-foreground text-sm text-center py-10">No metrics available</div>;
  }

  const data = [
    { subject: "Weak Hand", A: metrics.weakHandFinishing, fullMark: 100 },
    { subject: "Ball Handling", A: metrics.ballHandlingPressure, fullMark: 100 },
    { subject: "A/T Ratio", A: metrics.assistToTurnoverRatio, fullMark: 100 },
    { subject: "C&S Efficiency", A: metrics.catchAndShootEfficiency, fullMark: 100 },
    { subject: "Help Rotation", A: metrics.helpSideRotation, fullMark: 100 },
    { subject: "Off-Ball Space", A: metrics.offBallSpacing, fullMark: 100 },
    { subject: "IQ", A: metrics.basketballIQ, fullMark: 100 },
    { subject: "Grit", A: metrics.structuralGrit, fullMark: 100 },
  ];

  return (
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
          <Tooltip 
            contentStyle={{ backgroundColor: 'hsl(var(--popover))', borderColor: 'hsl(var(--border))', borderRadius: '8px' }}
            itemStyle={{ color: 'hsl(var(--primary))', fontWeight: 'bold' }}
          />
        </RadarChart>
      </ResponsiveContainer>
    </div>
  );
}
