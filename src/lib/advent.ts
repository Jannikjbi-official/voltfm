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
  /* --- Weitere Fassungen fuer feste Tage (der Zufall waehlt eine) --- */
  {
    day: 6,
    title: "Stiefel geputzt?",
    text: "In der Nacht auf den 6. Dezember stellen Kinder ihre geputzten Stiefel vor die Tür, morgens stecken Nüsse, Mandarinen und Schokolade darin. Wer heute leer ausgegangen ist: Hier gibt es wenigstens Musik.",
    href: "/radio",
    linkLabel: "Jetzt hören",
  },
  {
    day: 24,
    title: "Heiligabend",
    text: "Geschafft, die letzte Tür. Danke, dass du den ganzen Advent über reingeschaut hast. Wir wünschen dir ruhige, schöne Feiertage, mit den Menschen, die dir wichtig sind, und der Musik, die dazugehört.",
    href: "/radio",
    linkLabel: "Jetzt hören",
  },

  /* --- Noch mehr Weihnachtslieder --- */
  {
    title: "Rudolph",
    text: "Rudolph mit der roten Nase hat sich 1939 Robert L. May für ein Heftchen eines amerikanischen Kaufhauses ausgedacht. Sein Schwager Johnny Marks machte daraus das Lied, 1949 sang es Gene Autry.",
  },
  {
    title: "Fairytale of New York",
    text: "The Pogues und Kirsty MacColl haben „Fairytale of New York“ 1987 veröffentlicht. Ein Weihnachtslied, in dem sich zwei Leute ziemlich heftig streiten, und trotzdem einer der beliebtesten Weihnachtssongs in Großbritannien.",
  },
  {
    title: "Rockin’ Around the Christmas Tree",
    text: "Brenda Lee war 13, als sie den Song 1958 aufnahm. Platz 1 der US-Charts erreichte er erst im Dezember 2023, 65 Jahre später.",
  },
  {
    title: "Jingle Bell Rock",
    text: "Bobby Helms hat „Jingle Bell Rock“ 1957 aufgenommen. Seitdem kommt der Song jedes Jahr zurück, spätestens wenn die ersten Lichter in der Stadt hängen.",
  },
  {
    title: "Happy Xmas (War Is Over)",
    text: "John Lennon und Yoko Ono haben „Happy Xmas (War Is Over)“ 1971 veröffentlicht. Im Hintergrund singt ein Kinderchor aus Harlem mit.",
  },
  {
    title: "Wonderful Christmastime",
    text: "Paul McCartney hat „Wonderful Christmastime“ 1979 aufgenommen und fast alles darauf selbst eingespielt. Der Synthesizer-Sound ist bis heute sofort zu erkennen.",
  },
  {
    title: "Do They Know It’s Christmas?",
    text: "1984 riefen Bob Geldof und Midge Ure für Band Aid Musikerinnen und Musiker zusammen, um gegen die Hungersnot in Äthiopien zu helfen. Die Aufnahme entstand an einem einzigen Tag.",
  },
  {
    title: "Alle Jahre wieder",
    text: "Den Text schrieb Wilhelm Hey 1837, die bekannteste Melodie stammt von Friedrich Silcher. Seitdem kommt das Lied, wie der Titel verspricht, alle Jahre wieder.",
  },
  {
    title: "Leise rieselt der Schnee",
    text: "Das Lied schrieb der Pfarrer Eduard Ebel 1895, Text und Melodie. Ursprünglich hieß es „Weihnachtsgruß“.",
  },
  {
    title: "O du fröhliche",
    text: "Johannes Daniel Falk schrieb den Text 1816 in Weimar für Kinder, um die er sich kümmerte. Die Melodie stammt aus einem sizilianischen Marienlied.",
  },

  /* --- Braeuche aus aller Welt --- */
  {
    title: "Der Weihnachtsfrieden 1914",
    text: "Im ersten Weltkrieg legten an Weihnachten 1914 an manchen Stellen der Westfront Soldaten die Waffen nieder. Sie sangen Weihnachtslieder, tauschten Kleinigkeiten und spielten zum Teil Fußball zwischen den Gräben.",
  },
  {
    title: "Weihnachten in Japan",
    text: "In Japan essen viele Familien an Weihnachten Brathähnchen von KFC. Der Brauch geht auf eine Werbekampagne von 1974 zurück und ist inzwischen so beliebt, dass man vorbestellen muss.",
  },
  {
    title: "Bücherflut in Island",
    text: "In Island gibt es an Heiligabend Bücher, und dann wird gelesen, am besten mit Schokolade. Der Brauch heißt Jólabókaflóð, Weihnachtsbücherflut.",
  },
  {
    title: "Weihnachten im Sommer",
    text: "In Australien fällt Weihnachten in den Hochsommer. Statt Schnee gibt es oft Grillen, Strand und Sonnencreme.",
  },
  {
    title: "Die Weihnachtsgurke",
    text: "In den USA gilt sie als deutscher Brauch: Eine Glasgurke wird im Baum versteckt, wer sie findet, bekommt ein extra Geschenk. In Deutschland kennt sie dagegen kaum jemand.",
  },
  {
    title: "Frohe Weihnachten auf …",
    text: "Joyeux Noël (Französisch), Buon Natale (Italienisch), Feliz Navidad (Spanisch), God Jul (Schwedisch), Vrolijk Kerstfeest (Niederländisch), Wesołych Świąt (Polnisch). Such dir eins aus und schick es jemandem.",
  },
  {
    title: "Christbaumkugeln aus Lauscha",
    text: "Die gläserne Christbaumkugel kommt aus Lauscha in Thüringen. Glasbläser fertigten dort im 19. Jahrhundert die ersten, und bis heute wird dort Baumschmuck geblasen.",
  },
  {
    title: "Striezelmarkt",
    text: "Der Dresdner Striezelmarkt wurde 1434 zum ersten Mal erwähnt und gilt als einer der ältesten Weihnachtsmärkte Deutschlands. Sein Name kommt vom Striezel, einem alten Wort für Stollen.",
  },
  {
    title: "Advent heißt Ankunft",
    text: "Das Wort kommt vom lateinischen „adventus“, Ankunft. Der Advent beginnt am vierten Sonntag vor Weihnachten, deshalb ist er jedes Jahr unterschiedlich lang.",
  },
  {
    title: "Der Weihnachtsstern",
    text: "Die Pflanze mit den roten Blättern stammt aus Mexiko. Die roten „Blüten“ sind übrigens Blätter, die eigentlichen Blüten sind die kleinen gelben Knospen in der Mitte.",
  },
  {
    title: "Sternsinger",
    text: "Um den 6. Januar ziehen Sternsinger von Haus zu Haus und schreiben mit Kreide den Segen an die Tür, etwa 20*C+M+B+27. Die Buchstaben stehen für „Christus mansionem benedicat“: Christus segne dieses Haus.",
  },

  /* --- Noch mehr Rezepte --- */
  {
    title: "Schoko-Crossies",
    text: "200 Gramm Schokolade langsam schmelzen, 100 Gramm Cornflakes unterheben, mit zwei Teelöffeln kleine Häufchen auf Backpapier setzen und fest werden lassen. Fertig in zehn Minuten, weg in fünf.",
  },
  {
    title: "Vanillekipferl",
    text: "250 g Mehl, 200 g kalte Butter, 100 g gemahlene Mandeln, 80 g Zucker und das Mark einer Vanilleschote verkneten, eine Stunde kühlen. Kleine Hörnchen formen, bei 180 Grad etwa 10 Minuten backen und noch warm in Puderzucker mit Vanillezucker wälzen.",
  },
  {
    title: "Butterplätzchen",
    text: "250 g Mehl, 125 g Butter, 100 g Zucker, ein Ei und eine Prise Salz verkneten, eine halbe Stunde kühlen. Ausrollen, ausstechen, bei 180 Grad 8 bis 10 Minuten backen. Verzieren ist Pflicht, Streusel sind erlaubt.",
  },
  {
    title: "Zimt-Popcorn",
    text: "Popcorn wie gewohnt machen. Etwas Butter schmelzen, einen Löffel Zucker und einen halben Teelöffel Zimt einrühren und über das warme Popcorn geben. Gut durchschütteln, fertig ist der Filmabend.",
  },
  {
    title: "Bratapfel-Tee",
    text: "Einen Apfel in Würfel schneiden und mit einer Zimtstange, zwei Nelken und einem halben Liter Wasser zehn Minuten köcheln lassen. Abseihen, mit etwas Honig süßen. Riecht wie ein Weihnachtsmarkt.",
  },

  /* --- Noch mehr zum Basteln --- */
  {
    title: "Schneekugel im Glas",
    text: "Eine kleine Figur mit wasserfestem Kleber auf die Innenseite eines Schraubglasdeckels kleben. Glas mit Wasser und einem Schuss Glycerin füllen, etwas Glitzer dazu, Deckel fest zuschrauben, umdrehen. Schnee nach Bedarf.",
  },
  {
    title: "Papierkette",
    text: "Bunte Papierstreifen schneiden, den ersten zu einem Ring kleben, den nächsten hindurchfädeln und ebenfalls zukleben. Nach einer Stunde Musik hast du eine Kette durchs ganze Zimmer.",
  },
  {
    title: "Kartoffelstempel",
    text: "Eine Kartoffel halbieren, einen Stern oder Baum hineinschnitzen, in Farbe tauchen und auf Packpapier drucken. Schon hast du Geschenkpapier, das sonst niemand hat.",
  },
  {
    title: "Windlicht",
    text: "Ein leeres Marmeladenglas mit Transparentpapier oder getrockneten Blättern bekleben, ein Teelicht hinein. Bitte nicht unbeaufsichtigt brennen lassen.",
  },
  {
    title: "Futter für die Vögel",
    text: "Kokosfett schmelzen, Vogelfutter einrühren und in Förmchen oder leere Joghurtbecher füllen, einen Faden mit hinein. Fest werden lassen und draußen aufhängen. Die Vögel freuen sich über den Winter.",
  },
  {
    title: "Tannenzapfen-Wichtel",
    text: "Einen Tannenzapfen als Körper nehmen, eine Holzperle als Kopf aufkleben und aus Filz eine kleine Zipfelmütze schneiden. Ein paar davon, und das Fensterbrett ist bewohnt.",
  },

  /* --- Noch mehr Ideen --- */
  {
    title: "Song-Bingo",
    text: "Schreib dir neun Wörter auf einen Zettel, etwa Schnee, Glocken, Christmas, Herz, Engel, Nacht, Licht, Baum und Stern. Hör eine Stunde VoltFM und streich ab, was in den Songs vorkommt. Drei in einer Reihe: Bingo.",
    href: "/radio",
    linkLabel: "Jetzt hören",
  },
  {
    title: "Weihnachts-Stadt-Land-Fluss",
    text: "Neue Spalten für den Abend: Weihnachtslied, Plätzchen, Geschenk, etwas Rotes, etwas, das glitzert. Wer bei „X“ noch was findet, hat gewonnen.",
  },
  {
    title: "Wer bin ich?",
    text: "Jeder bekommt einen Zettel mit einer Weihnachtsfigur auf die Stirn: Rentier, Engel, Schneemann, Nussknacker. Mit Ja-Nein-Fragen herausfinden, wer man ist.",
  },
  {
    title: "Drei gute Dinge",
    text: "Schreib heute drei Dinge auf, die dieses Jahr gut waren. Klein ist erlaubt. Leg den Zettel weg und lies ihn nächstes Jahr im Advent wieder.",
  },
  {
    title: "Brief an dich selbst",
    text: "Schreib dir einen Brief für den nächsten Advent: Was ist gerade los, was wünschst du dir, wer ist dir wichtig? Zukleben, irgendwo verstecken, in einem Jahr öffnen.",
  },
  {
    title: "Einfach mal helfen",
    text: "Frag heute jemanden in deiner Nachbarschaft, ob du etwas mitbringen oder tragen kannst. Kostet fünf Minuten und macht oft den Tag.",
  },
  {
    title: "Karaoke-Abend",
    text: "Mikrofon oder Haarbürste, egal: Heute wird ein Weihnachtslied laut mitgesungen. Wer sich nicht traut, fängt mit „Feliz Navidad“ an, das kann jeder.",
  },
  {
    title: "Weihnachtsfilm-Abend",
    text: "Decke, Tee, Plätzchen, und jeder darf einen Lieblingsfilm vorschlagen. Gewählt wird per Los, gemeckert wird nicht.",
  },
  {
    title: "Musik zum Dekorieren",
    text: "Baum schmücken, Fenster bekleben, Lichterkette entwirren. Klappt alles besser mit Musik im Hintergrund.",
    href: "/radio",
    linkLabel: "Jetzt hören",
  },

  /* --- Noch mehr Witze --- */
  {
    title: "Witz zum Fest",
    text: "„Mama, darf ich den Weihnachtsbaum anzünden?“ „Nein, nur die Kerzen.“",
  },
  {
    title: "Witz vom Nordpol",
    text: "Warum ist der Weihnachtsmann so gut in Karate? Weil er den schwarzen Gürtel hat.",
  },
  {
    title: "Kalter Witz",
    text: "Was essen Schneemänner am liebsten? Eis am Stiel.",
  },

  /* --- Noch mehr von VoltFM --- */
  {
    title: "Wer steckt hinter VoltFM?",
    text: "Lern das Team kennen, das VoltFM möglich macht.",
    href: "/moderatoren",
    linkLabel: "Zum Team",
  },
  {
    title: "Mach mit",
    text: "Moderieren, schreiben oder hinter den Kulissen helfen: Vielleicht bist du nächstes Jahr selbst dabei.",
    href: "/mitmachen",
    linkLabel: "So machst du mit",
  },
  {
    title: "Für Streamer",
    text: "Streamst du über die Feiertage? Mit dem Stream-Overlay zeigst du in OBS, was gerade auf VoltFM läuft.",
    href: "/overlay",
    linkLabel: "Zum Overlay",
  },
  {
    title: "Was steht an?",
    text: "Specials und Community-Termine findest du bei den Events.",
    href: "/events",
    linkLabel: "Zu den Events",
  },
  {
    title: "Im Fokus",
    text: "Hier stellen wir Leute aus Team und Community vor. Mach es dir mit einem Tee gemütlich und lies rein.",
    href: "/spotlight",
    linkLabel: "Reinlesen",
  },
  {
    title: "Keinen Beitrag verpassen",
    text: "Die News gibt es auch als RSS-Feed für deinen Feedreader.",
    href: "/news/feed.xml",
    linkLabel: "RSS-Feed",
  },
  {
    title: "Wie hieß der Song noch mal?",
    text: "Unter „Was lief wann“ steht jeder Song mit Tag und Uhrzeit. Praktisch, wenn dir nur noch die Melodie im Kopf herumgeht.",
    href: "/gespielt",
    linkLabel: "Nachschauen",
  },
];
