import { Check, Clock, Crown, Dices, MapPin, Users } from "lucide-react";
import type { ReactNode } from "react";
import Button from "@/components/Button";
import Tag from "@/components/Tag";

// Accueil public : seuls les visiteurs non connectés arrivent ici
// (AuthGuard redirige un utilisateur connecté vers son tableau de bord).

const STEPS = [
  {
    numeral: "I",
    title: "Trouvez une table",
    text: "Parcourez les campagnes et les one‑shots par système de jeu, niveau et date.",
  },
  {
    numeral: "II",
    title: "Posez vos questions",
    text: "Échangez avec le MJ avant de vous engager, puis envoyez votre candidature.",
  },
  {
    numeral: "III",
    title: "Entrez dans la campagne",
    text: "Une fois accepté, retrouvez les autres joueurs et créez votre personnage.",
  },
  {
    numeral: "IV",
    title: "Jouez à date fixe",
    text: "Chaque séance a son lieu public, son horaire et ses places restantes.",
  },
];

// Fragments d'interface (données d'exemple) illustrant chaque rôle
function GameMasterFragment() {
  const applications = [
    {
      pseudo: "Ysolde_Barde",
      note: "Première campagne, très motivée !",
      pending: true,
    },
    { pseudo: "Tomas42", note: "Joue à D&D depuis 6 ans.", pending: false },
  ];
  return (
    <div className="h-full rounded-sm border border-border-strong bg-surface-raised p-4 shadow-[0_16px_36px_-16px_rgb(0_0_0/0.8)]">
      <p className="font-display text-label font-bold tracking-wider text-gold uppercase">
        Candidatures · Les Brumes de Ravenloft
      </p>
      <ul className="mt-3 flex flex-col divide-y divide-border">
        {applications.map(({ pseudo, note, pending }) => (
          <li key={pseudo} className="flex flex-wrap items-center gap-3 py-3">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-full border border-gold font-display text-caption font-bold text-gold">
              {pseudo[0]}
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-display text-body font-bold text-foreground">
                {pseudo}
              </p>
              <p className="text-caption text-muted">{note}</p>
            </div>
            {pending ? (
              <span className="flex gap-2 text-label">
                <span className="rounded-sm bg-gold px-2.5 py-0.5 text-background">
                  Accepter
                </span>
                <span className="rounded-sm border border-gold px-2.5 py-0.5 text-gold">
                  Refuser
                </span>
              </span>
            ) : (
              <span className="rounded-sm border border-success px-2 py-0.5 font-display text-tag tracking-wider text-success uppercase">
                Acceptée
              </span>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

function PlayerFragment() {
  const sessions = [
    {
      day: "Jeu.",
      date: "12",
      month: "Déc.",
      title: "Les Brumes de Ravenloft",
      place: "Le Dé d'Or · 11e",
      time: "19:30",
    },
    {
      day: "Sam.",
      date: "14",
      month: "Déc.",
      title: "Le Train de minuit",
      place: "La Taverne du Gobelin · 5e",
      time: "19:00",
    },
  ];
  return (
    <div className="h-full rounded-sm border border-border-strong bg-surface-raised p-4 shadow-[0_16px_36px_-16px_rgb(0_0_0/0.8)]">
      <p className="font-display text-label font-bold tracking-wider text-gold uppercase">
        Mes prochaines séances
      </p>
      <ul className="mt-3 flex flex-col divide-y divide-border">
        {sessions.map((session) => (
          <li key={session.title} className="flex items-center gap-3 py-3">
            <span className="flex w-11 shrink-0 flex-col items-center rounded-sm border border-gold py-1 text-gold">
              <span className="font-display text-micro uppercase">
                {session.day}
              </span>
              <span className="font-display text-lead leading-none font-bold">
                {session.date}
              </span>
              <span className="font-display text-micro uppercase">
                {session.month}
              </span>
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-display text-body font-bold text-foreground">
                {session.title}
              </p>
              <p className="flex items-center gap-1.5 text-caption text-muted">
                <MapPin className="size-3.5 shrink-0 text-gold" />
                {session.place} · {session.time}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

type TSide = {
  icon: typeof Crown;
  title: string;
  fragment: ReactNode;
  items: string[];
};

const SIDES: TSide[] = [
  {
    icon: Crown,
    title: "Vous menez la partie",
    fragment: <GameMasterFragment />,
    items: [
      "Publiez une campagne ou un one‑shot",
      "Répondez aux questions des joueurs intéressés",
      "Acceptez ou refusez les candidatures",
      "Planifiez vos séances sur les créneaux libres des lieux",
    ],
  },
  {
    icon: Dices,
    title: "Vous jouez",
    fragment: <PlayerFragment />,
    items: [
      "Filtrez les annonces par système et par niveau",
      "Candidatez auprès du MJ en quelques lignes",
      "Créez et faites évoluer vos personnages",
      "Suivez vos prochaines séances depuis votre tableau de bord",
    ],
  },
];

function Ornament({ className = "" }: { className?: string }) {
  return (
    <div className={`flex items-center gap-3 ${className}`} aria-hidden>
      <span className="h-px w-16 bg-border-strong" />
      <span className="size-2 rotate-45 border border-gold" />
      <span className="h-px w-16 bg-border-strong" />
    </div>
  );
}

// Aperçu de l'application avec des données d'exemple, purement illustratif
function AppPreview() {
  return (
    <figure className="relative mx-auto w-full max-w-[34rem]">
      <div
        className="home-preview flex flex-col"
        role="img"
        aria-label="Aperçu de l'application : une séance, une candidature acceptée et une fiche de personnage (données d'exemple)"
      >
        {/* Candidature acceptée */}
        <div
          aria-hidden
          className="home-settle ml-auto w-[82%] rounded-sm border border-border bg-surface px-4 pt-4 pb-10 shadow-[0_12px_32px_-12px_rgb(0_0_0/0.7)]"
          style={
            {
              "--settle-y": "-14px",
              "--settle-delay": "120ms",
            } as React.CSSProperties
          }
        >
          <div className="flex items-center justify-between gap-3">
            <span className="rounded-sm border border-success px-2 py-0.5 font-display text-tag uppercase tracking-wider text-success">
              Candidature acceptée
            </span>
            <span className="text-caption text-muted">il y a 2 h</span>
          </div>
          <p className="mt-2 font-display text-body font-bold text-foreground">
            Les Brumes de Ravenloft
          </p>
          <p className="text-label text-muted">
            « Bienvenue à la table ! On commence jeudi. »
          </p>
        </div>

        {/* Séance à venir */}
        <div
          aria-hidden
          className="home-settle relative z-10 -mt-5 w-[94%] rounded-sm border border-border-strong bg-surface-raised p-[18px] shadow-[0_24px_48px_-16px_rgb(0_0_0/0.85)]"
          style={
            {
              "--settle-y": "18px",
              "--settle-delay": "0ms",
            } as React.CSSProperties
          }
        >
          <div className="flex gap-4">
            <div className="flex w-14 shrink-0 flex-col items-center rounded-sm border border-gold py-1.5 text-gold">
              <span className="font-display text-tag uppercase tracking-wider">
                Sam.
              </span>
              <span className="font-display text-h1 font-bold leading-none">
                14
              </span>
              <span className="font-display text-tag uppercase tracking-wider">
                Déc.
              </span>
            </div>
            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
              <div className="flex flex-wrap gap-2">
                <Tag>L&apos;Appel de Cthulhu</Tag>
              </div>
              <p className="font-display text-lead font-bold text-foreground">
                Le Train de minuit
              </p>
              <p className="flex items-center gap-1.5 text-label text-muted">
                <Crown className="size-3.5 shrink-0" />
                One-shot · MJ : Margaux_Gardienne
              </p>
            </div>
          </div>
          <dl className="mt-4 grid gap-2 border-t border-border pt-3 text-label sm:grid-cols-3">
            <div className="flex items-center gap-1.5">
              <Clock className="size-4 shrink-0 text-gold" />
              <dt className="sr-only">Horaires</dt>
              <dd className="text-foreground">19:00 – 23:00</dd>
            </div>
            <div className="flex items-center gap-1.5">
              <MapPin className="size-4 shrink-0 text-gold" />
              <dt className="sr-only">Lieu</dt>
              <dd className="text-foreground">Le Dé d&apos;Or · 11e</dd>
            </div>
            <div className="flex items-center gap-1.5">
              <Users className="size-4 shrink-0 text-gold" />
              <dt className="sr-only">Places</dt>
              <dd className="text-foreground">2 places sur 5</dd>
            </div>
          </dl>
        </div>

        {/* Personnage */}
        <div
          aria-hidden
          className="home-settle -mt-4 ml-[10%] w-[72%] rounded-sm border border-border bg-surface px-4 pt-10 pb-4 shadow-[0_12px_32px_-12px_rgb(0_0_0/0.7)]"
          style={
            {
              "--settle-y": "-10px",
              "--settle-delay": "200ms",
            } as React.CSSProperties
          }
        >
          <div className="flex items-center gap-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full border border-gold font-display text-label font-bold text-gold">
              S
            </span>
            <div className="min-w-0">
              <p className="font-display text-body font-bold text-foreground">
                Sélène Morvan
              </p>
              <p className="text-caption text-muted">Elfe · Rôdeuse · Niv. 3</p>
            </div>
          </div>
        </div>
      </div>
      <figcaption className="mt-4 text-center text-caption text-muted">
        Aperçu de l&apos;application · données d&apos;exemple
      </figcaption>
    </figure>
  );
}

export default function Home() {
  return (
    <>
      <main className="flex flex-1 flex-col">
        {/* Accroche */}
        <section className="home-hero relative overflow-hidden border-b border-border">
          <div className="mx-auto grid w-full max-w-6xl items-center gap-14 px-5 py-16 md:py-24 lg:grid-cols-2 lg:gap-12">
            <div className="flex flex-col items-start gap-6">
              <h1 className="font-display text-[clamp(2.25rem,5vw,3.5rem)] leading-[1.1] font-bold text-gold">
                Organisez vos aventures de JdR à Paris
              </h1>
              <p className="max-w-[34rem] text-lead text-foreground/85">
                Maître du jeu aguerri ou aventurier novice : trouvez une table
                près de chez vous, rejoignez une campagne et retrouvez votre
                groupe autour de séances planifiées dans des lieux publics
                parisiens.
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-2 text-lead">
                <Button
                  content="Créer un compte"
                  variant="gold"
                  href="/signup"
                />
                <Button content="Se connecter" variant="dark" href="/login" />
              </div>
              <Ornament className="pt-4" />
            </div>

            <AppPreview />
          </div>
        </section>

        {/* Le parcours */}
        <section className="mx-auto w-full max-w-6xl px-5 py-20 md:py-28">
          <div className="mx-auto flex max-w-2xl flex-col items-center gap-3 text-center">
            <h2 className="font-display text-[clamp(1.75rem,3.5vw,2.5rem)] leading-tight font-bold text-gold">
              De l&apos;annonce à la table
            </h2>
            <p className="text-lead text-foreground/85">
              Un seul fil, de la lecture d&apos;une annonce à la séance du jeudi
              soir.
            </p>
          </div>

          <ol className="relative mt-14 grid gap-10 md:grid-cols-4 md:gap-8">
            {/* Fil doré reliant les étapes */}
            <span
              aria-hidden
              className="absolute top-5 right-[12.5%] left-[12.5%] hidden h-px bg-border-strong md:block"
            />
            {STEPS.map((step) => (
              <li
                key={step.numeral}
                className="relative flex gap-4 md:flex-col md:items-center md:text-center"
              >
                <span className="relative flex size-10 shrink-0 items-center justify-center">
                  <span
                    aria-hidden
                    className="absolute inset-1 rotate-45 border border-gold bg-background"
                  />
                  <span className="relative font-display text-label font-bold text-gold">
                    {step.numeral}
                  </span>
                </span>
                <div className="flex flex-col gap-1.5">
                  <h3 className="font-display text-lead font-bold text-foreground">
                    {step.title}
                  </h3>
                  <p className="text-body text-muted">{step.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        {/* Les deux rôles */}
        <section className="border-y border-border bg-surface">
          <div className="mx-auto w-full max-w-6xl px-5 py-20 md:py-28">
            <div className="mx-auto flex max-w-2xl flex-col items-center gap-3 text-center">
              <h2 className="font-display text-[clamp(1.75rem,3.5vw,2.5rem)] leading-tight font-bold text-gold">
                Des deux côtés de l&apos;écran
              </h2>
              <p className="text-lead text-foreground/85">
                Un même compte peut mener une campagne le mardi et jouer dans
                une autre le samedi.
              </p>
            </div>

            <div className="mt-14 grid md:grid-cols-2 md:grid-rows-[auto_1fr_auto]">
              {SIDES.map(({ icon: Icon, title, fragment, items }, index) => (
                <div
                  key={title}
                  className={`flex flex-col gap-5 py-8 md:row-span-3 md:grid md:grid-rows-subgrid md:px-10 md:py-2 ${
                    index > 0
                      ? "border-t border-border md:border-t-0 md:border-l"
                      : ""
                  }`}
                >
                  <h3 className="flex items-center gap-3 font-display text-h1 font-bold text-foreground">
                    <Icon className="size-6 shrink-0 text-gold" aria-hidden />
                    {title}
                  </h3>
                  <div
                    role="img"
                    aria-label={`${title} : aperçu de l'application (données d'exemple)`}
                  >
                    <div aria-hidden className="h-full">
                      {fragment}
                    </div>
                  </div>
                  <ul className="flex flex-col gap-3">
                    {items.map((item) => (
                      <li
                        key={item}
                        className="flex items-start gap-3 text-lead text-foreground/85"
                      >
                        <Check
                          className="mt-1 size-4 shrink-0 text-gold"
                          aria-hidden
                        />
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
            <p className="mt-10 text-center text-caption text-muted">
              Aperçus de l&apos;application · données d&apos;exemple
            </p>
          </div>
        </section>

        {/* Appel final */}
        <section className="mx-auto flex w-full max-w-3xl flex-col items-center gap-6 px-5 py-20 text-center md:py-28">
          <Ornament />
          <h2 className="font-display text-[clamp(1.75rem,3.5vw,2.5rem)] leading-tight font-bold text-gold">
            Votre prochaine table vous attend
          </h2>
          <p className="text-lead text-foreground/85">
            Créez votre compte pour candidater, publier vos propres parties et
            suivre vos séances.
          </p>
          <div className="flex flex-wrap justify-center gap-3 text-lead">
            <Button content="Créer un compte" variant="gold" href="/signup" />
            <Button content="Se connecter" variant="dark" href="/login" />
          </div>
        </section>
      </main>

      <footer className="border-t border-border">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-2 px-5 py-6 text-caption text-muted">
          <span className="font-display text-label font-bold text-gold">
            Rollin&apos; Paris
          </span>
          <span>Jeu de rôle sur table à Paris</span>
        </div>
      </footer>
    </>
  );
}
