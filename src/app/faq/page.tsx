import type { Metadata } from "next";
import Link from "next/link";

import { PageHeader } from "@/components/common/page-header";
import { ButtonLink } from "@/components/common/button-link";
import { FaqList } from "./faq-list";
import { Icon, DiscordIcon } from "@/lib/icons";
import { features, radio, site } from "@/lib/site";
import { isPlayerEmbedded } from "@/services/settings/player";

export const metadata: Metadata = {
  title: "Häufige Fragen",
  description:
    "Wie du VoltFM hörst, was gerade lief, wie du dir Songs wünschst und mitmachst — kurz beantwortet.",
  alternates: { canonical: "/faq" },
};

/**
 * Antworten auf das, was tatsächlich gefragt wird.
 *
 * Bewusst konkret statt ausweichend: Wer hier landet, hat eine Frage und will
 * keine Broschüre. `answer` ist ein Knoten, damit Antworten verlinken können.
 */
/** `embedded`: ob der Player auf der Seite spielt (Admin → Einstellungen). */
function faqEntries(embedded: boolean): { question: string; answer: React.ReactNode }[] {
  return [
    {
      question: "Wie höre ich VoltFM?",
      answer: (
        <>
          Über den Play-Knopf unten im Player oder auf der <Link href="/radio">Radio-Seite</Link>.{" "}
          {embedded
            ? "Der Stream läuft direkt hier auf der Seite und spielt weiter, während du dich umsiehst."
            : `Der Klick öffnet den Webplayer von ${radio.externalName} in einem neuen Fenster, dort läuft unser Programm.`}{" "}
          Ein Konto brauchst du dafür nicht.
        </>
      ),
    },
    embedded
      ? {
          question: "Warum fragt ihr, bevor der Stream startet?",
          answer: (
            <>
              Der Ton kommt von den Servern von {radio.providerName}. Sobald dein Browser sich dorthin
              verbindet, erfährt {radio.providerName} deine IP-Adresse. Deshalb fragen wir einmal vorher
              und verbinden erst nach deinem Okay. Die Titelangaben holt unser eigener Server, dafür musst
              du nichts freigeben. Mehr dazu im <Link href="/datenschutz">Datenschutz</Link>.
            </>
          ),
        }
      : {
          question: "Warum öffnet sich zum Hören ein neues Fenster?",
          answer: (
            <>
              Die Nutzungsbedingungen von {radio.providerName} erlauben es, ihre Streams zu verlinken,
              aber nicht, sie auf fremden Seiten einzubauen. Daran halten wir uns. Was dabei an Daten
              übertragen wird, steht im <Link href="/datenschutz">Datenschutz</Link>.
            </>
          ),
        },
    {
      question: "Welcher Song lief gerade eben?",
      answer: (
        <>
          Unter <Link href="/gespielt">Was lief wann</Link> steht jeder Song mit Tag und Uhrzeit. Welche
          Songs bei uns am häufigsten laufen, zeigen die <Link href="/charts">Charts</Link>. Gezählt wird
          seit Ende November 2026, ältere Tage fehlen deshalb.
        </>
      ),
    },
    {
      question: "Kann ich mir einen Song wünschen?",
      answer: (
        <>
          Ja, über das{" "}
          <a href={site.songRequestUrl} target="_blank" rel="noreferrer noopener">
            VoltFM-Portal
          </a>
          . Solange wir über {radio.providerName} senden, läuft ein Wunsch nicht sofort, sondern kommt in
          die Playlist, wenn er zu uns passt. Ob das geklappt hat, siehst du im Portal.
        </>
      ),
    },
    ...(features.schedule
      ? []
      : [
          {
            question: "Warum gibt es keine festen Sendezeiten?",
            answer: (
              <>
                Unser Programm läuft gerade als eine durchgehende Playlist bei {radio.providerName}. Feste
                Sendezeiten können wir damit nicht verlässlich zusagen, und ein Sendeplan, der nicht stimmt,
                hilft niemandem. Sobald wir einen eigenen Sendeserver haben, gibt es wieder feste Sendungen.
                Wie es gerade aussieht, steht im <Link href="/programm">Programm</Link>.
              </>
            ),
          },
        ]),
    {
      question: "Wie kann ich mitmachen?",
      answer: (
        <>
          Offene Rollen, von Moderation bis Social Media, findest du im{" "}
          <a href={site.portalUrl} target="_blank" rel="noreferrer noopener">
            VoltFM-Portal
          </a>
          . Du meldest dich mit Discord an, bewirbst dich und siehst dort jederzeit den Stand. Auch eine
          eigene Sendung kannst du dort vorschlagen. Vorerfahrung brauchst du nicht.
        </>
      ),
    },
    {
      question: "Kann ich VoltFM in meinem Discord hören?",
      answer: (
        <>
          Ja, mit unserem Bot „VoltFM Radio“. Er spielt den Livestream in einem Sprachkanal deines
          Servers. Wie du ihn einrichtest, steht auf der <Link href="/bot">Bot-Seite</Link>.
        </>
      ),
    },
    {
      question: `Warum heißt die Station bei ${radio.providerName} ${site.station}?`,
      answer: (
        <>
          Die Station gehört Jannik, dem Gründer, und läuft seit Januar 2021 unter seinem Namen. Den
          Namen VoltFM gab es damals noch nicht. Eine neue Station hätte Verlauf, Einstellungen und
          Hörer gekostet. Die ganze Geschichte steht{" "}
          <Link href="/news/voltfm-geht-weiter-neue-webseite">in diesem Beitrag</Link>.
        </>
      ),
    },
    {
      question: "Kostet VoltFM etwas, und gibt es Werbung?",
      answer: (
        <>
          VoltFM kostet nichts und verdient nichts. Werbung im Stream kann es trotzdem geben: Die schaltet{" "}
          {radio.providerName} und bezahlt damit Ausstrahlung und Musikrechte. Darauf haben wir keinen
          Einfluss.
        </>
      ),
    },
    {
      question: "Wie erreiche ich euch?",
      answer: (
        <>
          Am schnellsten über ein Ticket im Discord. Alle Wege, auch per E-Mail, stehen auf der{" "}
          <Link href="/kontakt">Kontaktseite</Link>. Wartest du auf eine Antwort per Mail, schau bitte
          auch in deinen Spam-Ordner.
        </>
      ),
    },
  ];
}

export default async function FaqPage() {
  const FAQ = faqEntries(await isPlayerEmbedded());
  return (
    <>
      <PageHeader
        title="Gute Frage."
        description="Das wird uns am häufigsten gefragt, mit kurzen und ehrlichen Antworten."
        breadcrumbs={[
          { href: "/", label: "Start" },
          { href: "/faq", label: "Häufige Fragen" },
        ]}
        size="large"
      />

      <section className="shell pt-2">
        <div className="grid items-start gap-2 lg:grid-cols-[minmax(0,8fr)_minmax(0,4fr)]">
          <div>
            <FaqList items={FAQ} />
          </div>

          <div className="display-panel display-dots flex flex-col items-start gap-4 rounded-[var(--radius)] p-6 sm:p-8 lg:sticky lg:top-[calc(var(--header-height)+1.75rem)]">
            <p className="flex items-center gap-2 font-meta text-display-muted">
              <span className="led" aria-hidden="true" />
              offene leitung
            </p>
            <h2 className="font-display text-[2rem] text-balance text-volt sm:text-4xl">
              Deine Frage war nicht dabei?
            </h2>
            <p className="text-display-muted">
              Dann frag einfach. Im Discord ist meistens jemand von uns online.
            </p>
            <ButtonLink href={site.discordUrl} external variant="primary">
              <Icon icon={DiscordIcon} />
              Im Discord fragen
            </ButtonLink>
          </div>
        </div>
      </section>
    </>
  );
}
