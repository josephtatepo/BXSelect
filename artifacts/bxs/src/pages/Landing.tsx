import { Link } from "wouter";
import { ArrowRight, Activity, Zap, Shield, Users, Target, Database } from "lucide-react";
import {
  useGetCurrentUser,
  getGetCurrentUserQueryKey,
} from "@workspace/api-client-react";
import heroVideo from "@assets/gemini_generated_video_692c0ca3_1780854657537.mp4";

export default function Landing() {
  const { data: user } = useGetCurrentUser({
    query: { retry: false, queryKey: getGetCurrentUserQueryKey() },
  });
  const isAdmin = !!user?.isAdmin;

  return (
    <div className="min-h-screen bg-background -mt-8 flex flex-col">
      {/* Hero Section */}
      <section className="relative flex flex-col items-center justify-center min-h-[90vh] overflow-hidden text-center px-4">
        <video
          className="absolute inset-0 z-0 h-full w-full object-cover pointer-events-none motion-reduce:hidden"
          src={heroVideo}
          autoPlay
          loop
          muted
          playsInline
          preload="auto"
          aria-hidden="true"
        />
        {/* Readability overlays: keep the video visible, dark enough behind text */}
        <div className="absolute inset-0 z-0 pointer-events-none bg-background/45"></div>
        <div className="absolute inset-0 z-0 pointer-events-none bg-gradient-to-t from-background via-background/20 to-background/60"></div>
        <div className="absolute inset-0 z-0 opacity-25 pointer-events-none bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-primary/20 via-transparent to-transparent"></div>
        <div className="z-10 max-w-4xl space-y-8 animate-in fade-in slide-in-from-bottom-8 duration-1000">
          <Badge className="bg-primary/10 text-primary border-primary/20 hover:bg-primary/20 px-3 py-1 rounded-full uppercase tracking-widest text-xs font-bold mb-4 inline-flex items-center">
            <Zap className="w-3 h-3 mr-2" /> Elite Youth Basketball Ecosystem
          </Badge>
          <h1 className="text-5xl md:text-7xl font-display font-black uppercase tracking-tighter text-foreground leading-[1.1]">
            The New Standard For <br/>
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-orange-400">Scouting Precision</span>
          </h1>
          <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto font-medium">
            BXSelect is an exclusive, privacy-first talent pipeline bridging the gap between elite young athletes and verified evaluators. Data-driven. Invite-only.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-8">
            <Link href="/roster" className="inline-flex h-12 items-center justify-center rounded-md bg-primary px-8 text-sm font-medium text-primary-foreground shadow transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 uppercase tracking-widest">
              View Discovery Roster <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
            {isAdmin ? (
              <Link href="/admin" className="inline-flex h-12 items-center justify-center rounded-md border border-input bg-background px-8 text-sm font-medium shadow-sm transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 uppercase tracking-widest">
                Access Admin Center
              </Link>
            ) : (
              <Link href="/login" className="inline-flex h-12 items-center justify-center rounded-md border border-input bg-background px-8 text-sm font-medium shadow-sm transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 uppercase tracking-widest">
                Sign In
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* Philosophy Section */}
      <section className="py-24 bg-card/50 border-y border-border">
        <div className="container mx-auto px-4">
          <div className="grid md:grid-cols-3 gap-12 text-center md:text-left">
            <div className="space-y-4">
              <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center md:mx-0 mx-auto">
                <Shield className="h-6 w-6 text-primary" />
              </div>
              <h3 className="text-xl font-display font-bold uppercase tracking-tight">Privacy-First Pipeline</h3>
              <p className="text-muted-foreground text-sm leading-relaxed">
                Anonymized scouting grids protect youth identities while surfacing pure athletic and technical metrics to qualified evaluators.
              </p>
            </div>
            <div className="space-y-4">
              <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center md:mx-0 mx-auto">
                <Target className="h-6 w-6 text-primary" />
              </div>
              <h3 className="text-xl font-display font-bold uppercase tracking-tight">Multi-Dimensional Skill Matrix</h3>
              <p className="text-muted-foreground text-sm leading-relaxed">
                Beyond traditional stats. We evaluate structural grit, weak-hand finishing, and off-ball spacing to find complete players.
              </p>
            </div>
            <div className="space-y-4">
              <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center md:mx-0 mx-auto">
                <Database className="h-6 w-6 text-primary" />
              </div>
              <h3 className="text-xl font-display font-bold uppercase tracking-tight">Exclusive Invitations</h3>
              <p className="text-muted-foreground text-sm leading-relaxed">
                A closed-loop system for tournaments and camps. Coaches and players are vetted, invited, and managed through our unified engine.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Role Paths Section */}
      <section className="py-32 container mx-auto px-4">
        <div className="text-center mb-16 space-y-4">
          <h2 className="text-3xl md:text-5xl font-display font-bold uppercase tracking-tight">One Ecosystem. Four Paths.</h2>
          <p className="text-muted-foreground max-w-xl mx-auto">Tailored portals for every stakeholder in the development journey.</p>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            { title: "Player & Parent", desc: "Track development, review film, and manage exclusive invites.", icon: Users },
            { title: "Coach", desc: "Build rosters, assess team metrics, and communicate directly.", icon: Activity },
            { title: "Trainer", desc: "Log measurable progress and refine the multi-dimensional skill matrix.", icon: Zap },
            { title: "Agent / Scout", desc: "Access the anonymized discovery grid to unearth hidden talent.", icon: Target }
          ].map((role, i) => (
            <div key={i} className="group relative overflow-hidden rounded-xl border border-border bg-card p-6 transition-all hover:border-primary/50 hover:shadow-[0_0_20px_-5px_hsl(var(--primary)_/_0.2)]">
              <role.icon className="h-8 w-8 text-muted-foreground mb-4 group-hover:text-primary transition-colors" />
              <h4 className="text-lg font-display font-bold uppercase tracking-tight mb-2 group-hover:text-foreground">{role.title}</h4>
              <p className="text-sm text-muted-foreground">{role.desc}</p>
            </div>
          ))}
        </div>
      </section>
      
      {/* Footer CTA */}
      <section className="py-32 bg-primary/5 text-center px-4 border-t border-primary/10">
        <h2 className="text-4xl font-display font-black uppercase tracking-tight mb-6">Ready to enter the ecosystem?</h2>
        <Link href={isAdmin ? "/admin" : "/login"} className="inline-flex h-14 items-center justify-center rounded-md bg-primary px-10 text-sm font-bold text-primary-foreground shadow transition-colors hover:bg-primary/90 uppercase tracking-widest">
          {isAdmin ? "Enter Admin Center" : "Sign In"}
        </Link>
      </section>
    </div>
  );
}

// Inline badge for the hero
function Badge({ children, className }: { children: React.ReactNode, className?: string }) {
  return <span className={className}>{children}</span>;
}
