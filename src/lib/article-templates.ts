/**
 * Die Vorlagen, mit denen Admin → News → Vorlagen startet. Migration 031 legt
 * sie einmal an (nach Name, nur wenn es sie noch nicht gibt); danach gehoeren
 * sie dem Team und werden im Admin gepflegt.
 *
 * Eckige Klammern markieren, was ersetzt werden muss. Bilder fehlen bewusst:
 * Ein Platzhalterbild ohne echte Beschreibung wuerde das Speichern blockieren.
 */
export interface DefaultArticleTemplate {
  name: string;
  description: string;
  title: string;
  excerpt: string;
  content: string;
  categorySlug: string;
  tags: string[];
  order: number;
}

export const DEFAULT_ARTICLE_TEMPLATES: DefaultArticleTemplate[] = [
  {
    name: "Event-Ankündigung",
    description: "Ein Event steht an: wann, was, wie man dabei ist.",
    title: "[Name des Events] am [Datum]",
    excerpt: "Am [Datum] ab [Uhrzeit] Uhr: [ein Satz, worum es geht].",
    categorySlug: "events",
    tags: ["Event"],
    order: 10,
    content: `Am **[Wochentag, Datum]** ab **[Uhrzeit] Uhr** ist es so weit: [ein, zwei Sätze, worum es geht].

## Was dich erwartet

- [Programmpunkt]
- [Programmpunkt]
- [Programmpunkt]

## So bist du dabei

Einfach zur Startzeit auf [voltfm.xyz](/radio) einschalten. [Falls es etwas zum Mitmachen gibt: wie.]

Alle Infos stehen auch beim [Event](/events/[slug-des-events]). Fragen? Schreib uns im Discord.`,
  },
  {
    name: "Event-Rückblick",
    description: "Nach dem Event: wie es lief, Zahlen, Dank.",
    title: "So war [Name des Events]",
    excerpt: "[Ein Satz, wie es lief.] Ein Rückblick mit den schönsten Momenten.",
    categorySlug: "events",
    tags: ["Event", "Rückblick"],
    order: 20,
    content: `[Name des Events] ist vorbei. [Ein, zwei Sätze, wie es war.]

## Die schönsten Momente

- [Moment]
- [Moment]
- [Moment]

## In Zahlen

- [Zahl] Stunden auf Sendung
- [Zahl] Hörerinnen und Hörer gleichzeitig
- [Zahl] Songwünsche

## Danke

Danke an [Namen] und an alle, die zugehört haben. [Falls schon klar: wann es wieder passiert.]`,
  },
  {
    name: "Neu im Team",
    description: "Jemand ist neu dabei und stellt sich vor.",
    title: "Neu im Team: [Name]",
    excerpt: "[Name] ist neu bei VoltFM und kümmert sich um [Aufgabe].",
    categorySlug: "in-eigener-sache",
    tags: ["Team"],
    order: 30,
    content: `Ab sofort ist **[Name]** bei VoltFM dabei und kümmert sich um [Aufgabe].

## Wer ist [Name]?

[Zwei, drei Sätze: woher, was macht die Person sonst, welche Musik.]

## Was [Name] bei uns macht

[Ein, zwei Sätze zur Aufgabe.]

Sag gern Hallo im Discord. Du willst auch mitmachen? Offene Rollen findest du im [VoltFM-Portal](https://portal.voltfm.xyz/).`,
  },
  {
    name: "Playlist-Vorstellung",
    description: "Eine neue oder besondere Playlist im Programm.",
    title: "Neue Playlist: [Name der Playlist]",
    excerpt: "[Ein Satz, wonach die Playlist klingt und wann sie läuft.]",
    categorySlug: "musik",
    tags: ["Musik", "Playlist"],
    order: 40,
    content: `Ab [Datum] läuft bei uns **[Name der Playlist]**: [ein Satz, wonach sie klingt].

## Wann sie läuft

[Zum Beispiel: jeden Freitag ab 20 Uhr, oder: im Wechsel mit dem normalen Programm.]

## Was drin ist

- [Interpret] mit „[Song]“
- [Interpret] mit „[Song]“
- [Interpret] mit „[Song]“

Dir fehlt ein Song? Wünsch ihn dir im [VoltFM-Portal](https://portal.voltfm.xyz/).`,
  },
  {
    name: "Neu auf der Seite",
    description: "Neue Funktionen auf voltfm.xyz vorstellen.",
    title: "Neu auf VoltFM: [Was neu ist]",
    excerpt: "[Ein Satz: was neu ist und was du davon hast.]",
    categorySlug: "in-eigener-sache",
    tags: ["Website", "In eigener Sache"],
    order: 50,
    content: `[Ein, zwei Sätze Einleitung.]

## [Erste Neuerung]

[Was es ist, wo es steht, was du davon hast.]

## [Zweite Neuerung]

[Was es ist, wo es steht, was du davon hast.]

## Und sonst

- [Kleinigkeit]
- [Kleinigkeit]

Alles, was sich geändert hat, steht unter [Was ist neu](/neu). Wenn dir etwas auffällt, schreib uns im Discord.`,
  },
];
