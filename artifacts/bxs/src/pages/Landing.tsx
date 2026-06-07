import { useRef } from "react";
import { Link } from "wouter";
import { ArrowRight, Activity, Zap, Shield, Users, Target, Database } from "lucide-react";
import {
  motion,
  useScroll,
  useTransform,
  useSpring,
  useReducedMotion,
} from "framer-motion";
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
  const reduceMotion = useReducedMotion();

  // Drive the hero parallax from how far the hero has scrolled out of view.
  const heroRef = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  });
  // Spring-smooth the raw scroll progress for that "super smooth" glide.
  const progress = useSpring(scrollYProgress, {
    stiffness: 90,
    damping: 24,
    mass: 0.4,
  });

  const videoY = useTransform(progress, [0, 1], ["0%", "14%"]);
  const contentY = useTransform(progress, [0, 1], ["0%", "-22%"]);
  const contentOpacity = useTransform(progress, [0, 0.6], [1, 0]);
  const contentScale = useTransform(progress, [0, 1], [1, 0.94]);

  return (
    <div className="min-h-screen bg-background -mt-8 flex flex-col">
      {/* Hero Section */}
      <section
        ref={heroRef}
        className="relative flex flex-col items-center justify-center min-h-[90vh] overflow-hidden text-center px-4"
      >
        <motion.div
          className="absolute inset-0 z-0 pointer-events-none will-change-transform"
          style={reduceMotion ? undefined : { y: videoY }}
        >
          <video
            className="absolute -inset-[14%] h-[128%] w-[128%] object-cover motion-reduce:hidden"
            src={heroVideo}
            autoPlay
            loop
            muted
            playsInline
            preload="auto"
            aria-hidden="true"
          />
        </motion.div>
        {/* Readability overlays: kept static so text legibility never breaks */}
        <div className="absolute inset-0 z-0 pointer-events-none">
          <div className="absolute inset-0 bg-background/45"></div>
          <div className="absolute inset-0 bg-gradient-to-t from-background via-background/20 to-background/60"></div>
          <div className="absolute inset-0 opacity-25 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-primary/20 via-transparent to-transparent"></div>
        </div>
        <motion.div
          className="z-10 max-w-4xl space-y-8 will-change-transform"
          style={
            reduceMotion
              ? undefined
              : { y: contentY, opacity: contentOpacity, scale: contentScale }
          }
          initial={reduceMotion ? false : { opacity: 0, y: 32 }}
          animate={reduceMotion ? {} : { opacity: 1, y: 0 }}
          transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}
        >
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
        </motion.div>
      </section>

      {/* Philosophy Section */}
      <section className="py-24 bg-card/50 border-y border-border">
        <div className="container mx-auto px-4">
          <div className="grid md:grid-cols-3 gap-12 text-center md:text-left">
            {[
              { icon: Shield, title: "Privacy-First Pipeline", desc: "Anonymized scouting grids protect youth identities while surfacing pure athletic and technical metrics to qualified evaluators." },
              { icon: Target, title: "Multi-Dimensional Skill Matrix", desc: "Beyond traditional stats. We evaluate structural grit, weak-hand finishing, and off-ball spacing to find complete players." },
              { icon: Database, title: "Exclusive Invitations", desc: "A closed-loop system for tournaments and camps. Coaches and players are vetted, invited, and managed through our unified engine." },
            ].map((item, i) => (
              <Reveal key={item.title} delay={i * 0.12} reduceMotion={reduceMotion}>
                <div className="space-y-4">
                  <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center md:mx-0 mx-auto">
                    <item.icon className="h-6 w-6 text-primary" />
                  </div>
                  <h3 className="text-xl font-display font-bold uppercase tracking-tight">{item.title}</h3>
                  <p className="text-muted-foreground text-sm leading-relaxed">{item.desc}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Role Paths Section */}
      <section className="py-32 container mx-auto px-4">
        <Reveal reduceMotion={reduceMotion}>
          <div className="text-center mb-16 space-y-4">
            <h2 className="text-3xl md:text-5xl font-display font-bold uppercase tracking-tight">One Ecosystem. Four Paths.</h2>
            <p className="text-muted-foreground max-w-xl mx-auto">Tailored portals for every stakeholder in the development journey.</p>
          </div>
        </Reveal>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            { title: "Player & Parent", desc: "Track development, review film, and manage exclusive invites.", icon: Users },
            { title: "Coach", desc: "Build rosters, assess team metrics, and communicate directly.", icon: Activity },
            { title: "Trainer", desc: "Log measurable progress and refine the multi-dimensional skill matrix.", icon: Zap },
            { title: "Agent / Scout", desc: "Access the anonymized discovery grid to unearth hidden talent.", icon: Target }
          ].map((role, i) => (
            <Reveal key={role.title} delay={i * 0.1} reduceMotion={reduceMotion}>
              <div className="group relative overflow-hidden rounded-xl border border-border bg-card p-6 transition-all hover:border-primary/50 hover:shadow-[0_0_20px_-5px_hsl(var(--primary)_/_0.2)]">
                <role.icon className="h-8 w-8 text-muted-foreground mb-4 group-hover:text-primary transition-colors" />
                <h4 className="text-lg font-display font-bold uppercase tracking-tight mb-2 group-hover:text-foreground">{role.title}</h4>
                <p className="text-sm text-muted-foreground">{role.desc}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Footer CTA */}
      <section className="py-32 bg-primary/5 text-center px-4 border-t border-primary/10">
        <Reveal reduceMotion={reduceMotion}>
          <h2 className="text-4xl font-display font-black uppercase tracking-tight mb-6">Ready to enter the ecosystem?</h2>
          <Link href={isAdmin ? "/admin" : "/login"} className="inline-flex h-14 items-center justify-center rounded-md bg-primary px-10 text-sm font-bold text-primary-foreground shadow transition-colors hover:bg-primary/90 uppercase tracking-widest">
            {isAdmin ? "Enter Admin Center" : "Sign In"}
          </Link>
        </Reveal>
      </section>
    </div>
  );
}

/**
 * Scroll-triggered reveal: fades and lifts its children into place the first
 * time they enter the viewport. Falls back to a plain wrapper when the user
 * prefers reduced motion.
 */
function Reveal({
  children,
  delay = 0,
  reduceMotion,
}: {
  children: React.ReactNode;
  delay?: number;
  reduceMotion: boolean | null;
}) {
  if (reduceMotion) return <>{children}</>;
  return (
    <motion.div
      initial={{ opacity: 0, y: 40 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1], delay }}
    >
      {children}
    </motion.div>
  );
}

// Inline badge for the hero
function Badge({ children, className }: { children: React.ReactNode, className?: string }) {
  return <span className={className}>{children}</span>;
}
