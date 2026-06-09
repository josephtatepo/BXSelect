import {
  useGetAdminSummary,
  useGetCurrentUser,
  getGetCurrentUserQueryKey,
} from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Link } from "wouter";
import { Users, Trophy, Mail, UserCheck, ShieldCheck, ArrowRight, ShieldPlus, KeyRound } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

export default function AdminDashboard() {
  const { data: summary, isLoading, error } = useGetAdminSummary();
  const { data: currentUser } = useGetCurrentUser({
    query: { retry: false, queryKey: getGetCurrentUserQueryKey() },
  });

  if (isLoading) {
    return (
      <div className="space-y-8 animate-in fade-in duration-500">
        <div className="space-y-2">
          <Skeleton className="h-10 w-48" />
          <Skeleton className="h-4 w-96" />
        </div>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-32 rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  if (error || !summary) {
    return (
      <div className="text-center py-20 text-destructive font-display text-xl">
        Failed to load admin summary.
      </div>
    );
  }

  return (
    <div className="space-y-12 animate-in fade-in duration-500">
      <div className="space-y-2">
        <div className="flex items-center gap-3">
          <ShieldCheck className="h-8 w-8 text-primary" />
          <h1 className="text-4xl font-display font-bold uppercase tracking-tight text-foreground">Control Center</h1>
        </div>
        <p className="text-muted-foreground text-sm font-medium uppercase tracking-wider">Ecosystem Overview & Management</p>
      </div>

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3">
        <StatCard title="Total Players" value={summary.playerCount} icon={Users} />
        <StatCard title="Total Coaches" value={summary.coachCount} icon={UserCheck} />
        <StatCard title="Tournaments" value={summary.tournamentCount} icon={Trophy} />
        <StatCard title="Roster Entries" value={summary.rosterEntryCount} icon={Users} />
        <StatCard title="Pending Invites" value={summary.pendingInvitationCount} icon={Mail} />
        <StatCard title="Scout Requests" value={summary.pendingAccessRequestCount} icon={KeyRound} />
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Link href="/admin/players" className="group block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-xl">
          <Card className="h-full bg-card border-card-border transition-all duration-300 hover:border-primary/50 hover:shadow-[0_0_20px_-5px_hsl(var(--primary)_/_0.3)]">
            <CardHeader>
              <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center mb-4 group-hover:bg-primary/20 transition-colors">
                <Users className="h-6 w-6 text-primary" />
              </div>
              <CardTitle className="font-display uppercase tracking-tight text-2xl group-hover:text-primary transition-colors">Player Registry</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground mb-6">Review pending submissions, enter skill ratings, manage film, and approve prospects onto the discovery roster.</p>
              <div className="flex items-center text-sm font-bold text-primary uppercase tracking-wider">
                Manage Players <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
              </div>
            </CardContent>
          </Card>
        </Link>

        <Link href="/admin/coaches" className="group block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-xl">
          <Card className="h-full bg-card border-card-border transition-all duration-300 hover:border-primary/50 hover:shadow-[0_0_20px_-5px_hsl(var(--primary)_/_0.3)]">
            <CardHeader>
              <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center mb-4 group-hover:bg-primary/20 transition-colors">
                <UserCheck className="h-6 w-6 text-primary" />
              </div>
              <CardTitle className="font-display uppercase tracking-tight text-2xl group-hover:text-primary transition-colors">Coach Pipeline</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground mb-6">Manage coaching staff, track onboarding status, and issue new invitations to the ecosystem.</p>
              <div className="flex items-center text-sm font-bold text-primary uppercase tracking-wider">
                Manage Coaches <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
              </div>
            </CardContent>
          </Card>
        </Link>

        <Link href="/admin/tournaments" className="group block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-xl">
          <Card className="h-full bg-card border-card-border transition-all duration-300 hover:border-primary/50 hover:shadow-[0_0_20px_-5px_hsl(var(--primary)_/_0.3)]">
            <CardHeader>
              <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center mb-4 group-hover:bg-primary/20 transition-colors">
                <Trophy className="h-6 w-6 text-primary" />
              </div>
              <CardTitle className="font-display uppercase tracking-tight text-2xl group-hover:text-primary transition-colors">Tournament Engine</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground mb-6">Create events, manage team sheets, track RSVPs, and coordinate roster gear sizes.</p>
              <div className="flex items-center text-sm font-bold text-primary uppercase tracking-wider">
                Manage Tournaments <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
              </div>
            </CardContent>
          </Card>
        </Link>

        <Link href="/admin/access-requests" className="group block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-xl">
          <Card className="h-full bg-card border-card-border transition-all duration-300 hover:border-primary/50 hover:shadow-[0_0_20px_-5px_hsl(var(--primary)_/_0.3)]">
            <CardHeader>
              <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center mb-4 group-hover:bg-primary/20 transition-colors">
                <KeyRound className="h-6 w-6 text-primary" />
              </div>
              <CardTitle className="font-display uppercase tracking-tight text-2xl group-hover:text-primary transition-colors">Scout Access</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground mb-6">Review scout access requests from coaches, trainers, and agents. Approve to grant verified access to player skill data and film.</p>
              <div className="flex items-center text-sm font-bold text-primary uppercase tracking-wider">
                Manage Requests <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
              </div>
            </CardContent>
          </Card>
        </Link>

        {currentUser?.isSuperAdmin && (
          <Link href="/admin/users" className="group block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-xl">
            <Card className="h-full bg-card border-card-border transition-all duration-300 hover:border-primary/50 hover:shadow-[0_0_20px_-5px_hsl(var(--primary)_/_0.3)]">
              <CardHeader>
                <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center mb-4 group-hover:bg-primary/20 transition-colors">
                  <ShieldPlus className="h-6 w-6 text-primary" />
                </div>
                <CardTitle className="font-display uppercase tracking-tight text-2xl group-hover:text-primary transition-colors">Admin Access</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground mb-6">Promote trusted members to admin or revoke access. Super admin only.</p>
                <div className="flex items-center text-sm font-bold text-primary uppercase tracking-wider">
                  Manage Admins <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
                </div>
              </CardContent>
            </Card>
          </Link>
        )}
      </div>
    </div>
  );
}

function StatCard({ title, value, icon: Icon }: { title: string, value: number, icon: any }) {
  return (
    <Card className="bg-card border-card-border overflow-hidden relative group">
      <div className="absolute top-0 right-0 p-4 opacity-5 pointer-events-none group-hover:opacity-10 transition-opacity">
        <Icon className="w-24 h-24" />
      </div>
      <CardHeader className="pb-2">
        <CardTitle className="text-xs font-bold uppercase tracking-widest text-muted-foreground flex items-center gap-2">
          <Icon className="h-4 w-4 text-primary" /> {title}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="text-4xl font-display font-black text-foreground">{value}</div>
      </CardContent>
    </Card>
  );
}
