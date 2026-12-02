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

/* --- Jeder hat seinen eigenen Kalender ------------------------------------
 *
 * Der Browser legt beim ersten Besuch eine Zufallskennung an (localStorage,
 * `voltfm-advent-seed`). Aus ihr folgen die Reihenfolge der Tueren im Raster
 * und welcher Inhalt hinter welcher Tuer steckt — fuer dieselbe Kennung
 * immer gleich, fuer jeden Besucher anders. Gespeichert wird die Kennung
 * nur im Browser; der Server rechnet mit ihr und vergisst sie wieder.
 */

/** Zufallskennung aus dem Browser: nur Kleinbuchstaben und Ziffern. */
export function isAdventSeed(value: unknown): value is string {
  return typeof value === "string" && /^[a-z0-9]{8,40}$/.test(value);
}

/** Kleiner, reproduzierbarer Zufallsgenerator (mulberry32) aus einem Text. */
function rngFrom(text: string): () => number {
  let h = 1779033703 ^ text.length;
  for (let i = 0; i < text.length; i++) {
    h = Math.imul(h ^ text.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  let a = h >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffled<T>(list: readonly T[], random: () => number): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Reihenfolge der Tueren im Raster fuer diese Kennung. */
export function adventGridOrder(seed: string, year: number): number[] {
  const days = Array.from({ length: ADVENT_DOORS }, (_, i) => i + 1);
  return shuffled(days, rngFrom(`raster:${year}:${seed}`));
}

export const ADVENT_TITLE_MAX = 60;
export const ADVENT_TEXT_MAX = 400;
export const ADVENT_LINK_LABEL_MAX = 40;

/** Ein Link hinter einer Tuer: eine Seite von VoltFM oder eine https-Adresse. */
export function isAdventHref(value: string): boolean {
  return /^\/(?!\/)[^\s]*$/.test(value) || /^https:\/\/[^\s]+$/.test(value);
}

/** Ein Inhalt im Topf des Kalenders. */
export interface AdventItem {
  title: string;
  text: string;
  href?: string;
  linkLabel?: string;
  /**
   * Gehoert fest zu diesem Tag (Nikolaus am 6.). Ohne Tag wandert der Inhalt
   * und landet bei jedem Besucher hinter einer anderen Tuer — oder gar nicht.
   */
  day?: number;
}

/** Was hinter einer offenen Tuer steckt. */
export interface AdventDoorContent extends Omit<AdventItem, "day"> {
  day: number;
}

/**
 * Verteilt den Topf auf die 24 Tueren, passend zur Kennung.
 *
 * Tage mit festem Inhalt bekommen diesen (gibt es mehrere, entscheidet der
 * Zufall). Die uebrigen Tage ziehen ohne Zuruecklegen aus den wandernden
 * Inhalten; erst wenn der Topf leer ist, wird er neu gemischt.
 */
export function assignAdventDoors(items: readonly AdventItem[], seed: string, year: number): Map<number, AdventItem> {
  const random = rngFrom(`inhalt:${year}:${seed}`);
  const result = new Map<number, AdventItem>();

  const wandering = items.filter((item) => !item.day);
  let pot = shuffled(wandering, random);

  for (let day = 1; day <= ADVENT_DOORS; day++) {
    const fixed = items.filter((item) => item.day === day);
    if (fixed.length > 0) {
      result.set(day, fixed[Math.floor(random() * fixed.length)]);
      continue;
    }
    if (wandering.length === 0) continue;
    if (pot.length === 0) pot = shuffled(wandering, random);
    result.set(day, pot.pop()!);
  }
  return result;
}

/**
 * Startbestand: kleine Dinge fuer die Adventszeit — Rezepte, Bastelideen,
 * Witze, Geschichten hinter Weihnachtsliedern und Braeuchen, dazu Ideen zum
 * Mitmachen bei VoltFM. Bewusst keine Preise und kein Geld.
 *
 * Es sind mehr Inhalte als Tueren: Jeder Besucher sieht eine andere Auswahl.
 * Die Fakten sind nachpruefbar; wer etwas ergaenzt, haelt es bitte genauso.
 * Pflege im Admin unter Redaktion → Adventskalender. Die Migration legt nur
 * fehlende Eintraege an (nach Titel) und fasst bearbeitete nie wieder an.
 */
export const DEFAULT_ADVENT_ITEMS: AdventItem[] = [
  /* --- Feste Tage --- */
  {
    day: 1,
    title: "Die erste Tür ist offen",
    text: "Ab heute geht hier jeden Tag eine Tür auf, bis Heiligabend. Dahinter: Rezepte, Bastelideen, Witze und ein paar Geschichten rund um Weihnachten. Dein Kalender sieht übrigens anders aus als der von allen anderen.",
    href: "/radio",
    linkLabel: "Jetzt hören",
  },
  {
    day: 4,
    title: "Barbarazweige",
    text: "Heute ist Barbaratag. Der Brauch: Schneide ein paar Zweige vom Kirsch- oder Apfelbaum und stell sie in eine Vase mit Wasser. Mit etwas Glück blühen sie an Weihnachten.",
  },
  {
    day: 6,
    title: "Nikolaus",
    text: "Der Nikolaustag erinnert an Nikolaus von Myra, einen Bischof aus dem 4. Jahrhundert, der Kinder beschenkt haben soll. Deshalb stehen heute früh die Stiefel vor der Tür. Hoffentlich war deiner voll.",
  },
  {
    day: 13,
    title: "Luciatag",
    text: "In Schweden wird heute Lucia gefeiert: Kinder und Jugendliche in weißen Gewändern ziehen singend durch Schulen und Kirchen, vorneweg Lucia mit einem Kerzenkranz auf dem Kopf. Ein Fest des Lichts mitten in der dunkelsten Zeit.",
  },
  {
    day: 21,
    title: "Lange Nächte",
    text: "Um den 21. Dezember ist der kürzeste Tag des Jahres. Ab jetzt werden die Tage wieder länger, erst ein paar Minuten, dann immer mehr. Bis dahin: Licht an, Radio an.",
    href: "/radio",
    linkLabel: "Jetzt hören",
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

  /* --- Weihnachtslieder --- */
  {
    title: "Last Christmas",
    text: "Wham! haben „Last Christmas“ 1984 veröffentlicht. Platz 1 der britischen Charts hat der Song trotzdem erst im Januar 2021 erreicht, 36 Jahre später. Ob er bei uns schon lief, siehst du unter „Was lief wann“.",
    href: "/gespielt",
    linkLabel: "Nachschauen",
  },
  {
    title: "Stille Nacht",
    text: "„Stille Nacht, heilige Nacht“ wurde an Heiligabend 1818 in Oberndorf bei Salzburg zum ersten Mal gesungen. Den Text schrieb Joseph Mohr, die Melodie Franz Xaver Gruber. Heute gibt es das Lied in Hunderten Sprachen.",
  },
  {
    title: "Feliz Navidad",
    text: "José Feliciano hat „Feliz Navidad“ 1970 aufgenommen, halb auf Spanisch, halb auf Englisch. Seitdem läuft es jedes Jahr wieder im Radio.",
  },
  {
    title: "Jingle Bells im Weltall",
    text: "Im Dezember 1965 meldeten die Astronauten von Gemini 6 ein „UFO“ im Polarorbit, mit einem Piloten im roten Anzug. Dann spielten sie „Jingle Bells“ auf einer Mundharmonika und kleinen Glöckchen, die sie an Bord geschmuggelt hatten.",
  },
  {
    title: "White Christmas",
    text: "Irving Berlin schrieb „White Christmas“, Bing Crosby sang es 1942 im Film „Holiday Inn“. Seine Aufnahme gilt als meistverkaufte Single aller Zeiten.",
  },
  {
    title: "O Tannenbaum",
    text: "Die Melodie ist ein altes Volkslied. Den Text, wie wir ihn heute zu Weihnachten singen, schrieb der Leipziger Lehrer Ernst Anschütz im Jahr 1824.",
  },

  /* --- Braeuche --- */
  {
    title: "Der erste Adventskranz",
    text: "Erfunden hat ihn Johann Hinrich Wichern 1839 in Hamburg: Im Rauhen Haus hängte er ein Wagenrad mit Kerzen auf, kleine für die Werktage und große für die Sonntage. So sahen die Kinder, wie lange es noch bis Weihnachten ist.",
  },

  /* --- Rezepte --- */
  {
    title: "Kinderpunsch",
    text: "Einen Liter Früchtetee kochen, je einen halben Liter Apfel- und Orangensaft dazu, eine Zimtstange, ein paar Nelken und etwas Honig. Langsam erwärmen, nicht kochen lassen. Schmeckt auch Großen.",
  },
  {
    title: "Bratäpfel",
    text: "Äpfel waschen und das Kerngehäuse ausstechen. Mit gehackten Nüssen, Rosinen, etwas Zimt und Honig füllen, ein Stück Butter obendrauf. Bei 180 Grad etwa 25 bis 30 Minuten backen. Dazu passt Vanillesoße.",
  },
  {
    title: "Heiße Schokolade",
    text: "Einen halben Liter Milch erwärmen, 100 Gramm Zartbitterschokolade in Stücken einrühren, bis sie geschmolzen ist. Eine Prise Zimt dazu, wer mag, etwas Sahne obendrauf.",
  },
  {
    title: "Gebrannte Mandeln",
    text: "200 Gramm Mandeln, 150 Gramm Zucker, ein Päckchen Vanillezucker, etwas Zimt und 100 Milliliter Wasser in einer Pfanne aufkochen. Rühren, bis der Zucker trocken und krümelig wird, dann weiter rühren, bis er wieder schmilzt und glänzt. Auf Backpapier abkühlen lassen.",
  },

  /* --- Basteln und Spielen --- */
  {
    title: "Schneeflocken aus Papier",
    text: "Ein quadratisches Blatt zweimal diagonal falten, dann noch einmal. Mit der Schere kleine Ecken und Bögen aus den Kanten schneiden, aufklappen, fertig. Jede wird anders, genau wie echte.",
  },
  {
    title: "Getrocknete Orangen",
    text: "Orangen in dünne Scheiben schneiden und im Ofen bei etwa 80 Grad zwei bis drei Stunden trocknen, die Tür einen Spalt offen. Mit einem Faden durchgezogen sind sie Baumschmuck, der nach Weihnachten riecht.",
  },
  {
    title: "Song-Raten",
    text: "Ein Spiel für den nächsten Abend mit Freunden: Einer summt ein Weihnachtslied, ohne Text. Wer es zuerst errät, summt als Nächstes. Schwerer, als es klingt.",
  },
  {
    title: "Ein Geschenk ohne Geld",
    text: "Stell jemandem eine Playlist zusammen: zehn Songs, die dich an diese Person erinnern, und zu jedem ein Satz, warum. Kostet nichts und bleibt hängen.",
  },
  {
    title: "Wichteln mit dem, was da ist",
    text: "Eine Idee für die Clique: Jeder verschenkt etwas, das er schon besitzt und das jemand anderem mehr Freude macht. Ein Buch, ein Spiel, eine Tasse. Ausgeben muss niemand etwas.",
  },
  {
    title: "Eine Karte von Hand",
    text: "Schreib heute jemandem eine Karte, der nicht damit rechnet. Drei Sätze reichen. Kommt mehr an als jede Nachricht.",
  },
  {
    title: "Lichter gucken",
    text: "Heute Abend ein Spaziergang durch die Nachbarschaft, nur um die beleuchteten Fenster anzuschauen. Kopfhörer rein, VoltFM an.",
    href: "/radio",
    linkLabel: "Jetzt hören",
  },

  /* --- Witze --- */
  {
    title: "Ein Witz für zwischendurch",
    text: "Wie nennt man einen Schneemann im Sommer? Eine Pfütze.",
  },
  {
    title: "Noch ein Witz",
    text: "Treffen sich zwei Tannenbäume. Fragt der eine: „Und, was machst du an Weihnachten?“ Sagt der andere: „Ich bleib zu Hause und lass mich schmücken.“",
  },
  {
    title: "Musikalischer Witz",
    text: "Was ist das Lieblingslied von Schneemännern? „Ice Ice Baby“.",
  },
  {
    title: "Witz aus der Backstube",
    text: "Was ist braun, knusprig und läuft durch den Wald? Ein Lebkuchen auf der Flucht.",
  },

  /* --- Mitmachen bei VoltFM --- */
  {
    title: "Dein Weihnachtssong",
    text: "Welcher Song gehört für dich zu Weihnachten dazu? Wünsch ihn dir, dann hören ihn alle mit.",
    href: "/wunsch",
    linkLabel: "Song wünschen",
  },
  {
    title: "Grüß jemanden",
    text: "Denk an jemanden, der gerade mithört, und schick einen Gruß. Nach der Freigabe läuft er über die Startseite.",
    href: "/gruesse",
    linkLabel: "Gruß schicken",
  },
  {
    title: "Musik für die Weihnachtsfeier",
    text: "Feiert ihr mit Freunden im Discord? Mit unserem Bot läuft VoltFM direkt in eurem Sprachkanal.",
    href: "/bot",
    linkLabel: "Zum Bot",
  },
  {
    title: "Was lief am häufigsten?",
    text: "In den Charts siehst du, welche Songs bei uns am öftesten gespielt wurden. Mal schauen, wie viele Weihnachtslieder es bis zum Fest nach oben schaffen.",
    href: "/charts",
    linkLabel: "Zu den Charts",
  },
];
