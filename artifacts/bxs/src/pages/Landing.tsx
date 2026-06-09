import { useRef } from "react";
import { Link } from "wouter";
import { ArrowRight, Activity, Zap, Users, Target, Dumbbell, Trophy, Video, UserPlus, CalendarCheck, MessageSquare } from "lucide-react";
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
import heroVideo from "@assets/VID-20260602-WA0163_1781037128915.mp4";

export default function Landing() {
  const { data: user } = useGetCurrentUser({
    query: { retry: false, queryKey: getGetCurrentUserQueryKey() },
  });
  const isAdmin = !!user?.isAdmin;
  const isLoggedIn = !!user;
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
            className="absolute left-0 right-0 w-full -top-[14%] -bottom-[14%] h-[128%] object-cover object-center motion-reduce:hidden"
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
            <Zap className="w-3 h-3 mr-2" /> Youth Basketball Development Platform
          </Badge>
          <h1 className="text-5xl md:text-7xl font-display font-black uppercase tracking-tighter text-foreground leading-[1.1]">
            Build Your Game.<br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-orange-400">Get Coached. Compete.</span>
          </h1>
          <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto font-medium">
            BXSelect helps young ballers improve through structured drills, coach-led tournaments, and real feedback on their game film — all in one place.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-8">
            {isAdmin ? (
              <Link href="/admin" className="inline-flex h-12 items-center justify-center rounded-md bg-primary px-8 text-sm font-medium text-primary-foreground shadow transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 uppercase tracking-widest">
                Enter Admin Center <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            ) : isLoggedIn ? (
              <Link href="/players/new" className="inline-flex h-12 items-center justify-center rounded-md bg-primary px-8 text-sm font-medium text-primary-foreground shadow transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 uppercase tracking-widest">
                Submit a Profile <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            ) : (
              <Link href="/players/new" className="inline-flex h-12 items-center justify-center rounded-md bg-primary px-8 text-sm font-medium text-primary-foreground shadow transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 uppercase tracking-widest">
                Get Started Free <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            )}
            <Link href="/roster" className="inline-flex h-12 items-center justify-center rounded-md border border-input bg-background px-8 text-sm font-medium shadow-sm transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 uppercase tracking-widest">
              View Prospects
            </Link>
          </div>
        </motion.div>
      </section>

      {/* Pillars Section */}
      <section className="py-24 bg-card/50 border-y border-border">
        <div className="container mx-auto px-4">
          <div className="grid md:grid-cols-3 gap-12 text-center md:text-left">
            {[
              {
                icon: Dumbbell,
                title: "Drill & Training Tracking",
                desc: "Log every rep. Coaches assign drills, track completion, and measure progress across the eight skill dimensions that define a complete player.",
              },
              {
                icon: Trophy,
                title: "Coach-Led Tournaments",
                desc: "Join structured, coach-run games and tournaments designed to challenge young athletes in real competitive settings — not just pick-up runs.",
              },
              {
                icon: Video,
                title: "Film Room + Coach Feedback",
                desc: "Upload game and training film. Coaches review your clips and drop timestamped comments — so every session becomes a lesson.",
              },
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

      {/* How It Works Section */}
      <section className="py-32 container mx-auto px-4">
        <Reveal reduceMotion={reduceMotion}>
          <div className="text-center mb-16 space-y-4">
            <h2 className="text-3xl md:text-5xl font-display font-bold uppercase tracking-tight">How It Works</h2>
            <p className="text-muted-foreground max-w-xl mx-auto">Three steps from raw potential to coach-verified growth.</p>
          </div>
        </Reveal>
        <div className="grid sm:grid-cols-3 gap-8 max-w-4xl mx-auto">
          {[
            {
              step: "01",
              icon: UserPlus,
              title: "Create Your Profile",
              desc: "Submit your athlete's profile — alias, position, measurables, and highlight film. Your stats stay private until a coach approves the submission.",
            },
            {
              step: "02",
              icon: CalendarCheck,
              title: "Train & Compete",
              desc: "Get assigned drills, join coach-led training sessions, and compete in structured tournament games tailored to your age group and skill level.",
            },
            {
              step: "03",
              icon: MessageSquare,
              title: "Get Coach Feedback",
              desc: "Coaches review your game and training film and leave detailed comments. Watch your skill matrix grow with every evaluated session.",
            },
          ].map((item, i) => (
            <Reveal key={item.step} delay={i * 0.14} reduceMotion={reduceMotion}>
              <div className="relative flex flex-col items-center text-center sm:items-start sm:text-left gap-4 p-6 rounded-xl border border-border bg-card hover:border-primary/40 transition-colors group">
                <div className="flex items-center gap-3">
                  <span className="font-display font-black text-4xl text-primary/20 leading-none select-none">{item.step}</span>
                  <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center group-hover:bg-primary/20 transition-colors shrink-0">
                    <item.icon className="h-5 w-5 text-primary" />
                  </div>
                </div>
                <div className="space-y-1">
                  <h4 className="text-base font-display font-bold uppercase tracking-tight">{item.title}</h4>
                  <p className="text-sm text-muted-foreground leading-relaxed">{item.desc}</p>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Role Paths Section */}
      <section className="py-32 bg-card/30 border-y border-border">
        <div className="container mx-auto px-4">
          <Reveal reduceMotion={reduceMotion}>
            <div className="text-center mb-16 space-y-4">
              <h2 className="text-3xl md:text-5xl font-display font-bold uppercase tracking-tight">One Ecosystem. Four Paths.</h2>
              <p className="text-muted-foreground max-w-xl mx-auto">Every role in the development journey has its own portal.</p>
            </div>
          </Reveal>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              {
                title: "Player & Parent",
                desc: "Submit your athlete's profile, track skill growth, review coach feedback, and manage tournament invites — all in one dashboard.",
                icon: Users,
              },
              {
                title: "Coach",
                desc: "Run drills, assign tournament rosters, and leave timestamped film comments that shape your players' development.",
                icon: Activity,
              },
              {
                title: "Trainer",
                desc: "Log measurable training progress and refine the eight-dimension skill matrix that reveals a player's true ceiling.",
                icon: Zap,
              },
              {
                title: "Agent / Scout",
                desc: "Access the anonymized discovery roster — skill-rated, film-backed prospects surfaced by coaches who've seen them play.",
                icon: Target,
              },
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
        </div>
      </section>

      {/* Footer CTA */}
      <section className="py-32 bg-primary/5 text-center px-4 border-t border-primary/10">
        <Reveal reduceMotion={reduceMotion}>
          <h2 className="text-4xl font-display font-black uppercase tracking-tight mb-4">Ready to develop your game?</h2>
          <p className="text-muted-foreground mb-8 max-w-md mx-auto">Submit a free profile today. Our coaching staff reviews every submission and builds a personalized development path.</p>
          {isAdmin ? (
            <Link href="/admin" className="inline-flex h-14 items-center justify-center rounded-md bg-primary px-10 text-sm font-bold text-primary-foreground shadow transition-colors hover:bg-primary/90 uppercase tracking-widest">
              Enter Admin Center
            </Link>
          ) : (
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link href="/players/new" className="inline-flex h-14 items-center justify-center rounded-md bg-primary px-10 text-sm font-bold text-primary-foreground shadow transition-colors hover:bg-primary/90 uppercase tracking-widest">
                Submit a Profile <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
              {!isLoggedIn && (
                <Link href="/login" className="inline-flex h-14 items-center justify-center rounded-md border border-input bg-background px-10 text-sm font-bold shadow-sm transition-colors hover:bg-accent hover:text-accent-foreground uppercase tracking-widest">
                  Sign In
                </Link>
              )}
            </div>
          )}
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
