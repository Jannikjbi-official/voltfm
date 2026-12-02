/**
 * Der Adventskalender (/advent) und die Weihnachtszeit auf der Seite.
 *
 * Alles rechnet in Senderzeit (Europe/Berlin): Tuer 5 geht in Oldenburg um
 * Mitternacht auf, nicht dann, wenn der Server in UTC den Tag wechselt.
 *
 * Phasen eines Jahres:
 * - `running`  1. bis 24. Dezember — Tueren bis einschliesslich heute sind offen
 * - `after`    25. Dezember bis 6. Januar — alle Tueren offen, Lichterkette an
 * - `off`      der Rest des Jahres — der Kalender wartet auf Dezember
 */
export const ADVENT_DOORS = 24;

/** Bis einschliesslich diesem Januartag bleiben Kalender und Lichter da. */
const SEASON_END_JANUARY_DAY = 6;

export type AdventPhase = "running" | "after" | "off";

export interface AdventState {
  phase: AdventPhase;
  /** Hoechste offene Tuer: 0 bis 24. */
  openUpTo: number;
  /** Der Advent, zu dem der Kalender gehoert — im Januar der vom Vorjahr. */
  year: number;
  /** Heute ist Tuer X dran (nur in `running`). */
  today: number | null;
}

/** Jahr, Monat (1–12) und Tag in Senderzeit. */
function berlinDate(now: Date): { year: number; month: number; day: number } {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", {
      timeZone: "Europe/Berlin",
      year: "numeric",
      month: "numeric",
      day: "numeric",
    })
      .formatToParts(now)
      .map((part) => [part.type, part.value]),
  );
  return { year: Number(parts.year), month: Number(parts.month), day: Number(parts.day) };
}

export function getAdventState(now: Date = new Date()): AdventState {
  const { year, month, day } = berlinDate(now);
  if (month === 12 && day <= ADVENT_DOORS) {
    return { phase: "running", openUpTo: day, year, today: day };
  }
  if (month === 12) return { phase: "after", openUpTo: ADVENT_DOORS, year, today: null };
  if (month === 1 && day <= SEASON_END_JANUARY_DAY) {
    return { phase: "after", openUpTo: ADVENT_DOORS, year: year - 1, today: null };
  }
  return { phase: "off", openUpTo: 0, year: month === 1 ? year - 1 : year, today: null };
}

/** Kalender im Menue, Lichterkette in der Kopfzeile: 1. Dezember bis 6. Januar. */
export function isChristmasSeason(now: Date = new Date()): boolean {
  return getAdventState(now).phase !== "off";
}

/**
 * Die Reihenfolge der Tueren im Raster. Fest statt zufaellig, damit das
 * Raster beim Server und im Browser gleich aussieht — und jedes Jahr gleich.
 */
export const ADVENT_GRID_ORDER = [
  7, 19, 2, 14, 23, 10, 5, 17, 1, 12, 21, 8, 15, 3, 24, 11, 6, 20, 13, 9, 18, 4, 22, 16,
] as const;

export const ADVENT_TITLE_MAX = 60;
export const ADVENT_TEXT_MAX = 400;
export const ADVENT_LINK_LABEL_MAX = 40;

/** Ein Link hinter einer Tuer: eine Seite von VoltFM oder eine https-Adresse. */
export function isAdventHref(value: string): boolean {
  return /^\/(?!\/)[^\s]*$/.test(value) || /^https:\/\/[^\s]+$/.test(value);
}

export interface AdventDoorContent {
  day: number;
  title: string;
  text: string;
  href?: string;
  linkLabel?: string;
}

/**
 * Startbestand: kleine Dinge fuer die Adventszeit — Rezepte, Bastelideen,
 * Witze, Geschichten hinter Weihnachtsliedern und Braeuchen, dazu Ideen zum
 * Mitmachen bei VoltFM. Bewusst keine Preise und kein Geld.
 *
 * Die Fakten sind nachpruefbar; wer eine Tuer aendert, haelt es bitte genauso.
 * Ueberschreiben im Admin unter Redaktion → Adventskalender. Die Migration
 * legt nur fehlende Tueren an und fasst bearbeitete nie wieder an.
 */
export const DEFAULT_ADVENT_DOORS: AdventDoorContent[] = [
  {
    day: 1,
    title: "Die erste Tür ist offen",
    text: "Ab heute geht hier jeden Tag eine Tür auf, bis Heiligabend. Dahinter: Rezepte, Bastelideen, Witze und ein paar Geschichten rund um Weihnachten. Bis morgen, und bis dahin: Musik an.",
    href: "/radio",
    linkLabel: "Jetzt hören",
  },
  {
    day: 2,
    title: "Dein Weihnachtssong",
    text: "Welcher Song gehört für dich zu Weihnachten dazu? Wünsch ihn dir, dann hören ihn alle mit.",
    href: "/wunsch",
    linkLabel: "Song wünschen",
  },
  {
    day: 3,
    title: "Ein Witz für zwischendurch",
    text: "Wie nennt man einen Schneemann im Sommer? Eine Pfütze.",
  },
  {
    day: 4,
    title: "Barbarazweige",
    text: "Heute ist Barbaratag. Der Brauch: Schneide ein paar Zweige vom Kirsch- oder Apfelbaum und stell sie in eine Vase mit Wasser. Mit etwas Glück blühen sie an Weihnachten.",
  },
  {
    day: 5,
    title: "Kinderpunsch",
    text: "Einen Liter Früchtetee kochen, je einen halben Liter Apfel- und Orangensaft dazu, eine Zimtstange, ein paar Nelken und etwas Honig. Langsam erwärmen, nicht kochen lassen. Schmeckt auch Großen.",
  },
  {
    day: 6,
    title: "Nikolaus",
    text: "Der Nikolaustag erinnert an Nikolaus von Myra, einen Bischof aus dem 4. Jahrhundert, der Kinder beschenkt haben soll. Deshalb stehen heute früh die Stiefel vor der Tür. Hoffentlich war deiner voll.",
  },
  {
    day: 7,
    title: "Last Christmas",
    text: "Wham! haben „Last Christmas“ 1984 veröffentlicht. Platz 1 der britischen Charts hat der Song trotzdem erst im Januar 2021 erreicht, 36 Jahre später. Ob er bei uns schon lief, siehst du unter „Was lief wann“.",
    href: "/gespielt",
    linkLabel: "Nachschauen",
  },
  {
    day: 8,
    title: "Grüß jemanden",
    text: "Denk an jemanden, der gerade mithört, und schick einen Gruß. Nach der Freigabe läuft er über die Startseite.",
    href: "/gruesse",
    linkLabel: "Gruß schicken",
  },
  {
    day: 9,
    title: "Schneeflocken aus Papier",
    text: "Ein quadratisches Blatt zweimal diagonal falten, dann noch einmal. Mit der Schere kleine Ecken und Bögen aus den Kanten schneiden, aufklappen, fertig. Jede wird anders, genau wie echte.",
  },
  {
    day: 10,
    title: "Noch ein Witz",
    text: "Treffen sich zwei Tannenbäume. Fragt der eine: „Und, was machst du an Weihnachten?“ Sagt der andere: „Ich bleib zu Hause und lass mich schmücken.“",
  },
  {
    day: 11,
    title: "Musik für die Weihnachtsfeier",
    text: "Feiert ihr mit Freunden im Discord? Mit unserem Bot läuft VoltFM direkt in eurem Sprachkanal.",
    href: "/bot",
    linkLabel: "Zum Bot",
  },
  {
    day: 12,
    title: "Stille Nacht",
    text: "„Stille Nacht, heilige Nacht“ wurde an Heiligabend 1818 in Oberndorf bei Salzburg zum ersten Mal gesungen. Den Text schrieb Joseph Mohr, die Melodie Franz Xaver Gruber. Heute gibt es das Lied in Hunderten Sprachen.",
  },
  {
    day: 13,
    title: "Luciatag",
    text: "In Schweden wird heute Lucia gefeiert: Kinder und Jugendliche in weißen Gewändern ziehen singend durch Schulen und Kirchen, vorneweg Lucia mit einem Kerzenkranz auf dem Kopf. Ein Fest des Lichts mitten in der dunkelsten Zeit.",
  },
  {
    day: 14,
    title: "Ein Geschenk ohne Geld",
    text: "Stell jemandem eine Playlist zusammen: zehn Songs, die dich an diese Person erinnern, und zu jedem ein Satz, warum. Kostet nichts und bleibt hängen.",
  },
  {
    day: 15,
    title: "Bratäpfel",
    text: "Äpfel waschen und das Kerngehäuse ausstechen. Mit gehackten Nüssen, Rosinen, etwas Zimt und Honig füllen, ein Stück Butter obendrauf. Bei 180 Grad etwa 25 bis 30 Minuten backen. Dazu passt Vanillesoße.",
  },
  {
    day: 16,
    title: "Der erste Adventskranz",
    text: "Erfunden hat ihn Johann Hinrich Wichern 1839 in Hamburg: Im Rauhen Haus hängte er ein Wagenrad mit Kerzen auf, kleine für die Werktage und große für die Sonntage. So sahen die Kinder, wie lange es noch bis Weihnachten ist.",
  },
  {
    day: 17,
    title: "Wünsch dir noch einen",
    text: "Weihnachtsklassiker oder gerade das Gegenteil? Beides ist erlaubt.",
    href: "/wunsch",
    linkLabel: "Song wünschen",
  },
  {
    day: 18,
    title: "Song-Raten",
    text: "Ein Spiel für den nächsten Abend mit Freunden: Einer summt ein Weihnachtslied, ohne Text. Wer es zuerst errät, summt als Nächstes. Schwerer, als es klingt.",
  },
  {
    day: 19,
    title: "Feliz Navidad",
    text: "José Feliciano hat „Feliz Navidad“ 1970 aufgenommen, halb auf Spanisch, halb auf Englisch. Seitdem läuft es jedes Jahr wieder im Radio.",
  },
  {
    day: 20,
    title: "Grüße zum Fest",
    text: "Kurz vor den Feiertagen: Grüß deine Leute, deine Familie oder einfach alle, die gerade mithören.",
    href: "/gruesse",
    linkLabel: "Gruß schicken",
  },
  {
    day: 21,
    title: "Lange Nächte",
    text: "Um den 21. Dezember ist der kürzeste Tag des Jahres. Ab jetzt werden die Tage wieder länger, erst ein paar Minuten, dann immer mehr. Bis dahin: Licht an, Radio an.",
    href: "/radio",
    linkLabel: "Jetzt hören",
  },
  {
    day: 22,
    title: "Der letzte Witz",
    text: "Was ist das Lieblingslied von Schneemännern? „Ice Ice Baby“.",
  },
  {
    day: 23,
    title: "Noch einmal schlafen",
    text: "Geschenke eingepackt? Klebeband noch da? Wenn nicht, ist morgen früh auch noch Zeit. Beim Einpacken hilft Musik.",
    href: "/radio",
    linkLabel: "Jetzt hören",
  },
  {
    day: 24,
    title: "Frohe Weihnachten",
    text: "Das ganze VoltFM-Team wünscht dir schöne Feiertage. Danke, dass du dabei bist und mithörst.",
    href: "/radio",
    linkLabel: "Jetzt hören",
  },
];
