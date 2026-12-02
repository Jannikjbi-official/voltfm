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
 * Startbestand: Jede Tuer zeigt auf etwas, das es auf VoltFM wirklich gibt.
 * Ueberschreiben im Admin unter Redaktion → Adventskalender — etwa fuer ein
 * Gewinnspiel oder einen Gruss aus dem Team. Die Migration legt nur fehlende
 * Tueren an und fasst bearbeitete nie wieder an.
 */
export const DEFAULT_ADVENT_DOORS: AdventDoorContent[] = [
  {
    day: 1,
    title: "Die erste Tür ist offen",
    text: "Bis Heiligabend geht hier jeden Tag eine Tür auf. Schau morgen wieder rein, und bis dahin: Musik an.",
    href: "/radio",
    linkLabel: "Jetzt hören",
  },
  {
    day: 2,
    title: "Wünsch dir was",
    text: "Fehlt dir ein Song im Programm? Wünsch ihn dir über das VoltFM-Portal.",
    href: "/wunsch",
    linkLabel: "Song wünschen",
  },
  {
    day: 3,
    title: "Grüß jemanden",
    text: "Ein Gruß an alle, die gerade mithören, läuft nach der Freigabe als Laufband über die Startseite.",
    href: "/gruesse",
    linkLabel: "Gruß schicken",
  },
  {
    day: 4,
    title: "Was läuft am häufigsten?",
    text: "In den Charts siehst du, welche Songs bei uns am öftesten gespielt wurden.",
    href: "/charts",
    linkLabel: "Zu den Charts",
  },
  {
    day: 5,
    title: "Wie hieß der Song noch mal?",
    text: "Unter „Was lief wann“ steht jeder Song mit Tag und Uhrzeit. Praktisch, wenn du nur noch die Melodie im Kopf hast.",
    href: "/gespielt",
    linkLabel: "Nachschauen",
  },
  {
    day: 6,
    title: "Nikolaus",
    text: "Heute ist Nikolaustag. Stell die Stiefel raus und das Radio an.",
    href: "/radio",
    linkLabel: "Jetzt hören",
  },
  {
    day: 7,
    title: "VoltFM in deinem Discord",
    text: "Mit dem Discord-Bot läuft VoltFM direkt in eurem Sprachkanal, auch bei der Weihnachtsfeier mit Freunden.",
    href: "/bot",
    linkLabel: "Zum Bot",
  },
  {
    day: 8,
    title: "Wer steckt dahinter?",
    text: "Lern das Team kennen, das VoltFM möglich macht.",
    href: "/moderatoren",
    linkLabel: "Zum Team",
  },
  {
    day: 9,
    title: "Mach mit",
    text: "Moderieren, schreiben oder hinter den Kulissen helfen: Im Portal kannst du dich bewerben.",
    href: "/mitmachen",
    linkLabel: "So machst du mit",
  },
  {
    day: 10,
    title: "Für Streamer",
    text: "Mit dem Stream-Overlay zeigst du in OBS, was gerade auf VoltFM läuft.",
    href: "/overlay",
    linkLabel: "Zum Overlay",
  },
  {
    day: 11,
    title: "Was steht an?",
    text: "Specials und Community-Termine findest du bei den Events.",
    href: "/events",
    linkLabel: "Zu den Events",
  },
  {
    day: 12,
    title: "Halbzeit",
    text: "Zwölf Türen sind auf, zwölf kommen noch. Zeit für einen Blick in die News.",
    href: "/news",
    linkLabel: "Zu den News",
  },
  {
    day: 13,
    title: "Keinen Beitrag verpassen",
    text: "Die News gibt es auch als RSS-Feed für deinen Feedreader.",
    href: "/news/feed.xml",
    linkLabel: "RSS-Feed",
  },
  {
    day: 14,
    title: "Im Fokus",
    text: "Hier stellen wir Leute aus Team und Community vor.",
    href: "/spotlight",
    linkLabel: "Reinlesen",
  },
  {
    day: 15,
    title: "Unsere Partner",
    text: "Projekte, mit denen wir zusammenarbeiten, findest du auf der Partnerseite.",
    href: "/partner",
    linkLabel: "Zu den Partnern",
  },
  {
    day: 16,
    title: "Schon im Discord?",
    text: "Ankündigungen, Support und die Community findest du auf unserem Discord-Server.",
    href: "/community",
    linkLabel: "Zur Community",
  },
  {
    day: 17,
    title: "Noch ein Wunsch",
    text: "Weihnachtslied oder lieber das Gegenteil? Wünsch es dir.",
    href: "/wunsch",
    linkLabel: "Song wünschen",
  },
  {
    day: 18,
    title: "Fragen?",
    text: "Die häufigsten Fragen zu VoltFM und ihre Antworten stehen gesammelt an einer Stelle.",
    href: "/faq",
    linkLabel: "Zu den Fragen",
  },
  {
    day: 19,
    title: "Was ist neu?",
    text: "Was sich an der Seite zuletzt geändert hat, steht unter „Was ist neu“.",
    href: "/neu",
    linkLabel: "Nachlesen",
  },
  {
    day: 20,
    title: "Noch ein Gruß",
    text: "Kurz vor Weihnachten: Grüß deine Leute über die Startseite.",
    href: "/gruesse",
    linkLabel: "Gruß schicken",
  },
  {
    day: 21,
    title: "Lange Nächte",
    text: "Draußen wird es früh dunkel. Gut, dass das Radio nicht ausgeht.",
    href: "/radio",
    linkLabel: "Jetzt hören",
  },
  {
    day: 22,
    title: "Über VoltFM",
    text: "Wie alles angefangen hat und wo es hingehen soll.",
    href: "/ueber-uns",
    linkLabel: "Über uns",
  },
  {
    day: 23,
    title: "Morgen ist es so weit",
    text: "Noch einmal schlafen. Bis dahin: die meistgespielten Songs zum Durchhören.",
    href: "/charts",
    linkLabel: "Zu den Charts",
  },
  {
    day: 24,
    title: "Frohe Weihnachten",
    text: "Das ganze VoltFM-Team wünscht dir schöne Feiertage. Danke, dass du dabei bist.",
    href: "/radio",
    linkLabel: "Jetzt hören",
  },
];
