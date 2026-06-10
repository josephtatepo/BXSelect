import { useState, useEffect } from "react";
import { Link } from "wouter";
import {
  ArrowRight,
  ShieldCheck,
  Activity,
  Crosshair,
  Users,
  Search,
  Eye,
  Lock,
  GitMerge,
} from "lucide-react";
import {
  useGetCurrentUser,
  getGetCurrentUserQueryKey,
} from "@workspace/api-client-react";

type Lang = "en" | "fr";

type Bi = { en: string; fr: string };

const t = {
  badge: { en: "The Official Framework", fr: "Le Cadre Officiel" },
  title: {
    en: "The BXSelect Blueprint",
    fr: "Le Blueprint BXSelect",
  },
  intro1: {
    en: "BXSelect is the elite launchpad for youth basketball scouting and player development. Operating as a private, invitation-only network, the platform provides a dedicated environment to track athletic growth, showcase rising talent, and safely connect players with high-level academy pathways.",
    fr: "BXSelect est la plateforme d'excellence pour le recrutement et le développement des jeunes joueurs de basketball. Fonctionnant comme un réseau privé sur invitation uniquement, la plateforme offre un environnement dédié au suivi de la progression athlétique, à la mise en valeur des talents émergents et à la connexion sécurisée des joueurs avec des filières d'académies de haut niveau.",
  },
  intro2: {
    en: "By replacing guesswork with verified skill milestones, BXSelect ensures that talent is evaluated accurately by the programs and scouts that matter most.",
    fr: "En remplaçant les approximations par des jalons de compétences vérifiés, BXSelect garantit que les talents sont évalués avec précision par les programmes et les recruteurs qui comptent vraiment.",
  },
  intro3: {
    en: "At the core of this ecosystem is an uncompromising commitment to player privacy. Every stat, highlight, and evaluation metric is locked down within an ultra-secure environment, protecting athlete data with strict security standards and ensuring profiles are exclusively accessible to verified, trusted partners.",
    fr: "Au cœur de cet écosystème se trouve un engagement sans compromis envers la vie privée des joueurs. Chaque statistique, highlight et métrique d'évaluation est sécurisé dans un environnement ultra-protégé, préservant les données des athlètes selon des normes de sécurité strictes et garantissant que les profils ne sont accessibles qu'à des partenaires vérifiés et de confiance.",
  },
  matrixHeading: {
    en: "The 8-Domain Skill Matrix",
    fr: "La Matrice des 8 Compétences",
  },
  matrixSub: {
    en: "This multi-dimensional matrix maps out both the technical (hard) and tactical/physical (soft) vectors used by certified coaches and trainers to track player progression within our ecosystem.",
    fr: "Cette matrice multidimensionnelle cartographie les vecteurs techniques (durs) et tactiques/physiques (souples) utilisés par les coachs et entraîneurs certifiés pour suivre la progression des joueurs dans notre écosystème.",
  },
  colDefinition: { en: "Definition", fr: "Définition" },
  colImportance: { en: "In-Game Importance", fr: "Importance en Match" },
  howHeading: {
    en: "How the Platform Works",
    fr: "Comment Fonctionne la Plateforme",
  },
  howSub: {
    en: "We have engineered an active development loop to seamlessly connect players and clubs while protecting youth data privacy.",
    fr: "Nous avons conçu une boucle de développement active pour connecter joueurs et clubs en toute fluidité, tout en protégeant la confidentialité des données des jeunes.",
  },
  rolesHeading: {
    en: "Core Ecosystem Benefits by Role",
    fr: "Avantages de l'Écosystème par Rôle",
  },
  ctaTitle: {
    en: "Ready to enter the ecosystem?",
    fr: "Prêt à rejoindre l'écosystème ?",
  },
  ctaRoster: { en: "View Discovery Roster", fr: "Voir le Roster Découverte" },
  ctaSignIn: { en: "Sign In", fr: "Se Connecter" },
  ctaAdmin: { en: "Admin Center", fr: "Centre Admin" },
} satisfies Record<string, Bi>;

const SKILLS: {
  num: number;
  title: Bi;
  definition: Bi;
  importance: Bi;
}[] = [
  {
    num: 1,
    title: { en: "Weak-Hand Finishing", fr: "Finition Main Faible" },
    definition: {
      en: "The ability to dribble, drive, and convert layups or close-range shots efficiently using the non-dominant hand under defensive pressure.",
      fr: "La capacité à dribbler, attaquer le cercle et réussir des doubles-pas ou tirs de près de manière efficace avec la main non-dominante sous la pression défensive.",
    },
    importance: {
      en: "Eliminates predictable defensive containment. Players who finish with both hands cannot be easily cut off or forced into traps.",
      fr: "Élimine le ciblage défensif prévisible. Un joueur capable de finir des deux mains ne peut pas être facilement bloqué ou enfermé.",
    },
  },
  {
    num: 2,
    title: {
      en: "Ball-Handling Pressure Tolerance",
      fr: "Tolérance à la Pression de Balle",
    },
    definition: {
      en: "Maintaining a low, secure dribble and stable body positioning when aggressively hounded by primary perimeter defenders or full-court traps.",
      fr: "Maintenir un dribble bas, sécurisé et une posture stable face à un marquage agressif des défenseurs extérieurs ou face à une presse tout-terrain.",
    },
    importance: {
      en: "Reduces critical unforced turnovers, controls game tempo, and allows the team to transition smoothly into half-court sets without breaking structural flow.",
      fr: "Réduit les pertes de balle cruciales, contrôle le tempo du jeu et permet à l'équipe de poser ses systèmes de jeu sans perdre son organisation.",
    },
  },
  {
    num: 3,
    title: {
      en: "Assist-to-Turnover Ratio",
      fr: "Ratio Passes Décisives / Pertes de Balle",
    },
    definition: {
      en: "A statistical and analytical mathematical relationship measuring a player's passing efficiency and playmaking decision-making versus risky possession losses.",
      fr: "Un indicateur statistique mesurant la précision des passes et les choix de création d'un joueur par rapport aux pertes de possession risquées.",
    },
    importance: {
      en: "The ultimate indicator of a reliable primary playmaker. High metrics ensure sustained ball security and maximum points per possession.",
      fr: "L'indicateur ultime d'un meneur de jeu fiable. Un ratio élevé garantit la sécurité du ballon et optimise les points marqués par possession.",
    },
  },
  {
    num: 4,
    title: {
      en: "Catch-and-Shoot Efficiency",
      fr: "Efficacité en Catch-and-Shoot",
    },
    definition: {
      en: "The fluid mechanical release and field-goal percentage of a jump shot immediately following a pass, without taking a dynamic live dribble.",
      fr: "La fluidité de la mécanique de tir et le pourcentage de réussite sur un tir en suspension pris immédiatement après réception d'une passe, sans dribbler.",
    },
    importance: {
      en: "Spaces the floor effectively. Threatening perimeter shooters force defenses to stretch, opening wide driving lanes for teammates.",
      fr: "Écarte le jeu efficacement. Un shooteur extérieur menaçant force la défense à s'étirer, ouvrant des couloirs de pénétration pour ses coéquipiers.",
    },
  },
  {
    num: 5,
    title: {
      en: "Help-Side Rotation Discipline",
      fr: "Discipline de Rotation Côté Aide",
    },
    definition: {
      en: "The tactical awareness to drop off a secondary assignment to close gaps, protect the paint, or take dynamic charges when a perimeter teammate gets beaten.",
      fr: "La lecture tactique permettant de quitter son joueur pour boucher les espaces, protéger la raquette ou provoquer des passages en force lorsqu'un coéquipier est dépassé.",
    },
    importance: {
      en: "Prevents easy layups and paint scores. It transforms individual perimeter defenders into a cohesive, unbreachable team wall.",
      fr: "Empêche les paniers faciles dans la raquette. Cela transforme des individualités extérieures en un bloc défensif collectif et impénétrable.",
    },
  },
  {
    num: 6,
    title: {
      en: "Off-Ball Court Spacing",
      fr: "Espacement sur le Terrain Sans Ballon",
    },
    definition: {
      en: "Active, smart movement to open spots along the perimeter, baseline cutting, or relocating to give the ball-handler clean passing angles.",
      fr: "Déplacements intelligents et actifs vers les espaces libres, coupes vers la ligne de fond ou repositionnements pour offrir des angles de passe clairs au porteur.",
    },
    importance: {
      en: "Destroys defensive stagnation. Dynamic off-ball movement forces defenders to constantly re-adjust, causing communication breakdowns and open shots.",
      fr: "Brise l'immobilisme offensif. Les mouvements sans ballon forcent les défenseurs à s'ajuster en permanence, provoquant des erreurs de communication.",
    },
  },
  {
    num: 7,
    title: { en: "Situational Basketball IQ", fr: "QI Basket Situationnel" },
    definition: {
      en: "Real-time situational awareness, understanding clock management, foul counts, identifying defensive mismatches, and executing deliberate system strategies under high stress.",
      fr: "Compréhension immédiate du jeu en temps réel, gestion du chrono, des fautes d'équipe, identification des avantages de taille/vitesse et exécution des consignes sous stress.",
    },
    importance: {
      en: "Decides close, competitive games in the final minutes. Players with high IQ rarely make mental errors that bleed team possessions.",
      fr: "Fait basculer les matchs serrés dans les dernières minutes. Les joueurs dotés d'un QI élevé commettent rarement des erreurs mentales coûteuses.",
    },
  },
  {
    num: 8,
    title: {
      en: "Structural Grit & Resilience",
      fr: "Détermination & Résilience Structurelle",
    },
    definition: {
      en: "Psychological maturity, containing emotional spikes, maintaining defensive communication, and hustling for loose balls even during poor personal shooting stretches.",
      fr: "Maturité psychologique, contrôle de ses émotions, maintien de la communication en défense et efforts constants sur les ballons traînants, même en cas de maladresse au tir.",
    },
    importance: {
      en: "Anchors team morale. A resilient player impacts winning through raw effort vectors when standard offensive systems stall out.",
      fr: "Stabilise le moral de l'équipe. Un joueur résilient pèse sur la victoire par son intensité et ses efforts, même lorsque l'attaque piétine.",
    },
  },
];

const STEPS: { icon: typeof Eye; title: Bi; body: Bi }[] = [
  {
    icon: Activity,
    title: { en: "Track", fr: "Suivre" },
    body: {
      en: "Trusted trainers and team coaches log objective performance metrics directly into a player's dynamic matrix based on training camp performance and elite select tournaments.",
      fr: "Les entraîneurs et coachs de confiance enregistrent des métriques de performance objectives directement dans la matrice dynamique du joueur, selon ses performances en camp d'entraînement et en tournois d'élite.",
    },
  },
  {
    icon: Lock,
    title: { en: "Protect", fr: "Protéger" },
    body: {
      en: "A player's name, precise geographic location, and contact parameters are locked behind a cryptographic security screen. Scouts see an entirely anonymized athletic profile.",
      fr: "Le nom du joueur, sa localisation géographique précise et ses coordonnées sont verrouillés derrière un écran de sécurité cryptographique. Les recruteurs ne voient qu'un profil athlétique entièrement anonymisé.",
    },
  },
  {
    icon: GitMerge,
    title: { en: "Match", fr: "Connecter" },
    body: {
      en: "When a registered academy or professional scout needs a specific player profile, they issue a connection request. The parent evaluates the opportunity and signs off via a secure digital handshake to open a direct line of communication.",
      fr: "Lorsqu'une académie enregistrée ou un recruteur professionnel a besoin d'un profil précis, il émet une demande de connexion. Le parent évalue l'opportunité et valide via une poignée de main numérique sécurisée pour ouvrir une ligne de communication directe.",
    },
  },
];

const ROLES: { icon: typeof Users; title: Bi; benefits: Bi[] }[] = [
  {
    icon: Users,
    title: { en: "Parents & Players", fr: "Parents et Joueurs" },
    benefits: [
      {
        en: "Absolute Privacy Control: Your child's personal identity records are entirely shielded from public web scrapers. You retain sole gatekeeping authority.",
        fr: "Contrôle Total de la Confidentialité : l'identité personnelle de votre enfant est totalement protégée des robots d'indexation. Vous gardez seul le pouvoir de décision.",
      },
      {
        en: "A Verified Growth Roadmap: Clear performance feedback loop directly from personal trainers to highlight exact structural milestones.",
        fr: "Une Feuille de Route Vérifiée : un retour de performance clair, directement transmis par les entraîneurs personnels pour souligner les étapes clés du développement.",
      },
      {
        en: "Direct, Unfiltered Exposure: Bypasses legacy internal system politics, allowing elite residential clubs to discover talent on pure data tiers.",
        fr: "Une Visibilité Directe et Sans Filtre : contourne les politiques internes obsolètes, permettant aux clubs d'élite de découvrir les talents sur des critères de données purs.",
      },
    ],
  },
  {
    icon: Crosshair,
    title: { en: "Personal Trainers", fr: "Entraîneurs Personnels" },
    benefits: [
      {
        en: "Professional Client Logs: Replaces scattered text histories and notebook logs with a clean, centralized workspace interface.",
        fr: "Suivi Client Professionnel : remplace les historiques de messages dispersés et les carnets de notes par une interface de travail centralisée et claire.",
      },
      {
        en: "Demonstrable Valuation Metrics: Proves baseline value to parents by showing visual, data-backed timeline charts tracking dynamic player improvement.",
        fr: "Des Métriques de Valeur Démontrables : prouve votre valeur aux parents grâce à des graphiques visuels et chronologiques retraçant la progression du joueur.",
      },
      {
        en: "Elevated Scouting Leverage: Your technical logs explicitly feed into the pipeline that flags prospects for elite international tournament circuits.",
        fr: "Un Levier de Recrutement Renforcé : vos relevés techniques alimentent directement le pipeline qui signale les prospects pour les circuits internationaux d'élite.",
      },
    ],
  },
  {
    icon: ShieldCheck,
    title: { en: "Team Coaches", fr: "Entraîneurs d'Équipe" },
    benefits: [
      {
        en: "Streamlined Roster Assembly: Instantly compile select rosters, manage playing time allocations, and build depth charts for tournament brackets.",
        fr: "Assemblage Simplifié des Effectifs : composez instantanément vos rosters, gérez le temps de jeu et bâtissez vos profondeurs d'effectif pour les tournois.",
      },
      {
        en: "Logistical Automation: Track training attendance, sync group game schedules, and streamline tournament kit uniform profiles.",
        fr: "Automatisation Logistique : suivez les présences aux entraînements, synchronisez les calendriers de matchs et gérez les profils d'équipements de tournoi.",
      },
      {
        en: "Objective Team Evaluation: Monitor seasonal changes across soft skill vectors (like Help-Side Rotation and Grit) to optimize active on-court lineups.",
        fr: "Évaluation Objective de l'Équipe : suivez l'évolution saisonnière des compétences souples (rotations défensives, détermination) pour optimiser vos cinq sur le terrain.",
      },
    ],
  },
  {
    icon: Search,
    title: { en: "Academy Scouts & Agents", fr: "Recruteurs et Agents" },
    benefits: [
      {
        en: "Verified Data Filtering: Filter premium global prospects using standardized physical tracking points and unedited drill session film instead of misleading edited tape.",
        fr: "Filtrage de Données Vérifiées : filtrez les meilleurs prospects mondiaux grâce à des points de mesure standardisés et des séquences d'entraînement non montées, plutôt que des montages trompeurs.",
      },
      {
        en: "Targeted Vacancy Sourcing: Quickly locate targeted profiles (e.g., a high-IQ playmaker) to address structural gaps on competitive academy rosters.",
        fr: "Sourcing Ciblé : localisez rapidement des profils précis (ex. un meneur à QI élevé) pour combler les manques structurels de vos effectifs.",
      },
      {
        en: "Secure Regulatory Compliance: Conduct scouting workflows through an infrastructure fully aligned with strict youth data privacy laws.",
        fr: "Conformité Réglementaire Sécurisée : menez vos activités de recrutement via une infrastructure pleinement conforme aux lois strictes sur la confidentialité des données des mineurs.",
      },
    ],
  },
];

export default function Blueprint() {
  const [lang, setLang] = useState<Lang>("en");
  const { data: user } = useGetCurrentUser({
    query: { retry: false, queryKey: getGetCurrentUserQueryKey() },
  });
  const isAdmin = !!user?.isAdmin;
  const L = (b: Bi) => b[lang];

  useEffect(() => {
    const previous = document.documentElement.lang;
    document.documentElement.lang = lang;
    return () => {
      document.documentElement.lang = previous;
    };
  }, [lang]);

  return (
    <div className="-mt-8">
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-border px-4 py-20 text-center">
        <div className="absolute inset-0 z-0 opacity-20 pointer-events-none bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-primary/30 via-background to-background"></div>
        <div className="relative z-10 mx-auto max-w-4xl space-y-6">
          {/* Language toggle */}
          <div className="flex justify-center">
            <div
              role="group"
              aria-label={lang === "en" ? "Select language" : "Choisir la langue"}
              className="inline-flex rounded-full border border-border bg-card/60 p-1 backdrop-blur"
            >
              {(["en", "fr"] as Lang[]).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => setLang(code)}
                  aria-pressed={lang === code}
                  className={`rounded-full px-4 py-1.5 text-xs font-bold uppercase tracking-widest transition-colors ${
                    lang === code
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {code === "en" ? "English" : "Français"}
                </button>
              ))}
            </div>
          </div>

          <span className="inline-flex items-center rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-xs font-bold uppercase tracking-widest text-primary">
            {L(t.badge)}
          </span>
          <h1 className="font-display text-4xl font-black uppercase leading-[1.05] tracking-tighter text-foreground md:text-6xl">
            {L(t.title)}
          </h1>
          <div className="mx-auto max-w-2xl space-y-4 text-base font-medium leading-relaxed text-muted-foreground md:text-lg">
            <p>{L(t.intro1)}</p>
            <p>{L(t.intro2)}</p>
            <p>{L(t.intro3)}</p>
          </div>
        </div>
      </section>

      <div className="container mx-auto max-w-5xl space-y-24 px-4 py-20">
        {/* Section 1 — Skill Matrix */}
        <section className="space-y-8">
          <SectionHeader
            index="01"
            title={L(t.matrixHeading)}
            sub={L(t.matrixSub)}
          />
          <div className="space-y-4">
            {SKILLS.map((s) => (
              <div
                key={s.num}
                className="rounded-xl border border-border bg-card p-6 transition-colors hover:border-primary/40"
              >
                <div className="flex items-start gap-4">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 font-display text-lg font-black text-primary">
                    {s.num}
                  </span>
                  <div className="flex-1 space-y-4">
                    <h3 className="font-display text-xl font-bold uppercase tracking-tight text-foreground">
                      {L(s.title)}
                    </h3>
                    <div className="grid gap-6 md:grid-cols-2">
                      <div className="space-y-1">
                        <span className="text-[10px] font-bold uppercase tracking-widest text-primary/80">
                          {L(t.colDefinition)}
                        </span>
                        <p className="text-sm leading-relaxed text-muted-foreground">
                          {L(s.definition)}
                        </p>
                      </div>
                      <div className="space-y-1">
                        <span className="text-[10px] font-bold uppercase tracking-widest text-primary/80">
                          {L(t.colImportance)}
                        </span>
                        <p className="text-sm leading-relaxed text-muted-foreground">
                          {L(s.importance)}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Section 2 — How it works */}
        <section className="space-y-8">
          <SectionHeader index="02" title={L(t.howHeading)} sub={L(t.howSub)} />
          <div className="grid gap-6 md:grid-cols-3">
            {STEPS.map((step) => (
              <div
                key={step.title.en}
                className="space-y-4 rounded-xl border border-border bg-card p-6"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
                  <step.icon className="h-6 w-6 text-primary" />
                </div>
                <h3 className="font-display text-lg font-bold uppercase tracking-tight text-foreground">
                  {L(step.title)}
                </h3>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {L(step.body)}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Section 3 — Roles */}
        <section className="space-y-8">
          <SectionHeader index="03" title={L(t.rolesHeading)} />
          <div className="grid gap-6 md:grid-cols-2">
            {ROLES.map((role) => (
              <div
                key={role.title.en}
                className="space-y-5 rounded-xl border border-border bg-card p-6"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-primary/10">
                    <role.icon className="h-5 w-5 text-primary" />
                  </div>
                  <h3 className="font-display text-lg font-bold uppercase tracking-tight text-foreground">
                    {L(role.title)}
                  </h3>
                </div>
                <ul className="space-y-3">
                  {role.benefits.map((b, i) => (
                    <li key={i} className="flex gap-3 text-sm leading-relaxed">
                      <ArrowRight className="mt-1 h-4 w-4 shrink-0 text-primary" />
                      <span className="text-muted-foreground">{L(b)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        {/* CTA */}
        <section className="rounded-2xl border border-primary/10 bg-primary/5 px-6 py-16 text-center">
          <h2 className="mb-8 font-display text-3xl font-black uppercase tracking-tight text-foreground md:text-4xl">
            {L(t.ctaTitle)}
          </h2>
          <div className="flex flex-col items-center justify-center gap-4 sm:flex-row">
            <Link
              href="/roster"
              className="inline-flex h-12 items-center justify-center rounded-md bg-primary px-8 text-sm font-bold uppercase tracking-widest text-primary-foreground shadow transition-colors hover:bg-primary/90"
            >
              {L(t.ctaRoster)} <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
            <Link
              href={isAdmin ? "/admin" : "/login"}
              className="inline-flex h-12 items-center justify-center rounded-md border border-input bg-background px-8 text-sm font-bold uppercase tracking-widest shadow-sm transition-colors hover:bg-accent hover:text-accent-foreground"
            >
              {isAdmin ? L(t.ctaAdmin) : L(t.ctaSignIn)}
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}

function SectionHeader({
  index,
  title,
  sub,
}: {
  index: string;
  title: string;
  sub?: string;
}) {
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3">
        <span className="font-display text-sm font-black text-primary">
          {index}
        </span>
        <span className="h-px flex-1 bg-border" />
      </div>
      <h2 className="font-display text-3xl font-bold uppercase tracking-tight text-foreground md:text-4xl">
        {title}
      </h2>
      {sub ? (
        <p className="max-w-3xl text-sm leading-relaxed text-muted-foreground md:text-base">
          {sub}
        </p>
      ) : null}
    </div>
  );
}
