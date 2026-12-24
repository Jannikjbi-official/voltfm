/**
 * Was sich an der Website geaendert hat, fuer /neu.
 *
 * Von Hand gepflegt und aus der Git-Historie abgeleitet
 * (`git log --format='%ad %s' --date=short`). Nur, was Besucher sehen —
 * Umbauten im Hintergrund stehen hier nicht. Neueste zuerst.
 */
export type ChangelogEntry = {
  /** ISO-Datum (YYYY-MM-DD). */
  date: string;
  title: string;
  items: string[];
};

export const changelog: ChangelogEntry[] = [
  {
    date: "2026-12-24",
    title: "Weihnachten auf der Startseite",
    items: [
      "Vom 24. bis 26. Dezember steht oben auf der Startseite eine Weihnachtsbühne: ein Lichterbaum wie auf unserem Banner, leiser Schnee und die nächste Sendung mit Countdown. Läuft die Sendung, zeigt sie „jetzt live“ und wie viel noch kommt.",
      "Grüße in die Sendung: Auf /gruesse gibt es, solange eine Sendung läuft oder als Nächstes kommt, das Häkchen „In der Sendung vorlesen lassen“.",
      "Neu im Admin unter Sender: das Sendungspult. Uhr, Restzeit, die Grüße für die laufende Sendung zum Freigeben und Abhaken, und was gerade lief. Es lädt sich alle 20 Sekunden neu.",
    ],
  },
  {
    date: "2026-12-23",
    title: "Grüße im Discord, /live, Ankündigungen und Player-Schalter",
    items: [
      "Freigegebene Grüße stehen jetzt auch in unserem Discord, im Kanal #grüße. Wird ein Gruß gelöscht oder doch abgelehnt, verschwindet er dort ebenfalls.",
      "Neu im Discord: /live für unser Team. Mit /live start kündigt der Bot in #on-air an, wer gerade moderiert, als große Karte mit Discord-Profilbild, dem Thema der Sendung und dem Song, der gerade läuft. Wer die Rolle Live-Ping hat, bekommt Bescheid.",
      "Mit /live planen kündigt das Team eine Sendung vorher an. Dazu legt der Bot ein Event im Discord an, bei dem du auf „Interessiert“ klicken kannst und zum Start erinnert wirst. Mit /live ende wird aus der Live-Karte „Sendung vorbei“, mit Beginn und Ende der Sendung. Das Event startet und endet dabei von selbst. Bei allen drei lässt sich auswählen, wer moderiert, und fürs Thema gibt es Vorschläge zum Aufklappen oder eigenen Text.",
      "Ankündigungen schreibt die Senderleitung jetzt mit /ankuendigung, als Karte mit unserem Banner und mit Ping nur für die Rolle, die es betrifft. Sie landen in #ankündigungen. In #sender-news stehen weiterhin nur die Beiträge von voltfm.xyz, automatisch.",
      "News im Discord kommen immer mit Banner: dem Titelbild des Beitrags, sonst unserem VoltFM-Banner. Unter jedem Beitrag in #sender-news und #ankündigungen kannst du direkt mit unseren eigenen VoltFM-Emojis reagieren.",
      "Unser Bot VoltFM Zentrale geht nicht mehr in den Sprachkanal und kümmert sich nur noch um die Karte in #läuft-gerade, um /live und um Ankündigungen. Das Radio im Sprachkanal spielt weiter unser Bot VoltFM Radio.",
      "Ob das Radio direkt hier auf der Seite spielt oder der Play-Knopf zum Webplayer von lautstation.de führt, können wir jetzt im Admin umschalten. Datenschutz, FAQ und Impressum beschreiben automatisch, was gerade gilt.",
      "Richtiggestellt: VoltFM gibt es seit März 2022, nicht seit Januar 2021. So steht es in unserer laut.fm-Statistik, und so steht es jetzt auch überall auf der Seite, in Über uns, Presse, FAQ und der Zeitleiste. Den Geburtstag feiern wir deshalb künftig im März.",
      "Neu auf Über uns: „Wer zuhört“, unsere Hörstunden und Hörer für jeden Monat seit März 2022, als Diagramm und als Tabelle. 2026 kamen fast doppelt so viele Hörstunden zusammen wie 2025, und der Dezember ist schon jetzt unser stärkster Monat. Auch im Pressebereich stehen jetzt Hörstunden und Rekordmonat.",
      "Im Admin gibt es dafür unter Redaktion den Bereich „Hörerzahlen“: Einmal im Monat Hörstunden und Hörer aus der laut.fm-Statistik eintragen, Über uns und Presse rechnen Summen, Rekorde und den Jahresvergleich selbst aus. Ein Monat, der noch läuft, bekommt ein „Stand vom“ und erscheint heller.",
      "Neue Events: Heiligabend 12 bis 24 Uhr „Besinnlich mit Liliya“, am 1. Weihnachtstag 12 bis 24 Uhr „jannikjbi live“.",
    ],
  },
  {
    date: "2026-12-02",
    title: "Adventskalender",
    items: [
      "Neu: der Adventskalender. Bis Heiligabend geht jeden Tag um Mitternacht eine Tür auf.",
      "Jeder hat seinen eigenen Kalender: Reihenfolge der Türen und was dahinter steckt, sind bei jedem anders. Nur Tage wie Nikolaus und Heiligabend sind bei allen gleich.",
      "Hinter den Türen stecken über 80 Sachen: Geschichten zu Weihnachtsliedern, Bräuche aus aller Welt, Rezepte, Bastelideen, Spiele und Witze.",
      "Bis zum 6. Januar hängt eine Lichterkette an der Kopfzeile. Wer in den Einstellungen weniger Bewegung gewählt hat, sieht sie ohne Blinken.",
    ],
  },
  {
    date: "2026-11-29",
    title: "Grüße, RSS und Häufige Fragen",
    items: [
      "Neu: Grüße. Mit Konto schickst du einen kurzen Gruß, nach unserer Freigabe läuft er auf der Startseite und steht unter Grüße.",
      "Die News gibt es jetzt als RSS-Feed, zum Beispiel für deinen Feedreader.",
      "Die FAQ passt zum Player: Sie erklärt, warum wir vor dem Abspielen fragen.",
      "Neue Antworten: welcher Song gerade lief, wie du mitmachst und wie VoltFM in deinen Discord kommt.",
    ],
  },
  {
    date: "2026-11-28",
    title: "Discord-Bot und Mitmachen",
    items: [
      "Unser Discord-Bot „VoltFM Radio“ ist öffentlich: Er spielt den Livestream im Sprachkanal deines Servers. Alles dazu auf der Bot-Seite, mit eigenen Nutzungsbedingungen und Datenschutzhinweisen.",
      "Auf der Startseite, beim Team und im Programm zeigt ein Kasten aus dem VoltFM-Portal, welche Rollen gerade gesucht werden.",
      "„Mitmachen“ steht im Menü und im Footer und führt direkt ins Portal.",
      "Das Programm ist wieder überall verlinkt: im Menü, im Footer und im Player.",
      "Oben im Menü stehen nur noch die wichtigsten Bereiche, alles Weitere klappt unter „Mehr“ auf.",
      "Im Footer steht jede Seite nur noch einmal.",
      "Der Beitrag „Neu auf VoltFM: Charts, Archiv und mehr“ fasst die Neuerungen der letzten Tage zusammen.",
    ],
  },
  {
    date: "2026-11-27",
    title: "Charts, Archiv und neue Seiten",
    items: [
      "Charts mit den meistgespielten Songs und Künstlern, gezählt ab jetzt.",
      "„Was lief wann“: das Archiv, welcher Song an welchem Tag lief.",
      "„Im Fokus“ stellt Leute aus Team und Community vor.",
      "Vergangene Events können einen Rückblick bekommen.",
      "Songwünsche, Bewerbungen und jetzt auch Ideen laufen über das VoltFM-Portal.",
      "Der Player spielt direkt hier auf der Seite.",
      "Neu: Overlay für Streamer, Medienkit auf der Presseseite, „Partner werden“ und „So geht's“.",
      "Partner werden: Die Anfrage läuft jetzt über das Portal statt über ein Discord-Ticket.",
      "Der Footer ist nach Themen in vier Spalten sortiert, Rechtliches steht neben dem Copyright.",
      "Auf der Kontaktseite steht, dass unsere Antwort im Spam-Ordner landen kann und wie du das änderst.",
    ],
  },
  {
    date: "2026-11-26",
    title: "Redesign „Gerät“",
    items: [
      "Die ganze Seite sieht jetzt aus wie ein Radio zum Anfassen: Platten, Displays und Tasten, hell oder dunkel.",
      "Neue Partnerseiten: Streamer und Projekte, mit denen wir zusammenarbeiten, jeweils mit eigener Unterseite.",
      "Als erster Partner ist Toki dabei.",
      "Das Handy-Menü hat die richtige Breite.",
    ],
  },
  {
    date: "2026-11-23",
    title: "Ideen aus dem Discord",
    items: [
      "Vorschläge und Playlist-Ideen aus dem Discord erscheinen auf der Seite, sobald wir sie freigegeben haben.",
      "Neuer Discord-Link.",
      "Neue Beiträge werden im Discord angekündigt.",
    ],
  },
  {
    date: "2026-11-17",
    title: "Verzeichnis-Links",
    items: [
      "Auf der Radio-Seite stehen Links zu Radio-Verzeichnissen, bei denen VoltFM ebenfalls zu finden ist.",
    ],
  },
  {
    date: "2026-11-15",
    title: "Neues Design",
    items: [
      "Neuer Look für alle Seiten.",
      "Die Programmseite ist am Handy nicht mehr breiter als der Bildschirm.",
    ],
  },
  {
    date: "2026-11-14",
    title: "Meilensteine",
    items: [
      "Automatische Beiträge zu Hörerzahlen und zum Jahrestag.",
      "Der Beitrag „Zwei Wochen VoltFM in Zahlen“.",
      "Die Titelangaben von laut.fm werden zuverlässiger abgerufen.",
    ],
  },
  {
    date: "2026-11-13",
    title: "Bewerbungsportal",
    items: [
      "Unser eigenes Bewerbungsportal ist online, dazu ein Beitrag.",
      "Am Handy ist nichts mehr breiter als der Bildschirm, und Tippflächen sind größer.",
      "Im Footer steht ein „Made by“-Abzeichen.",
    ],
  },
  {
    date: "2026-10-27",
    title: "„Das Cover ist die Bühne“",
    items: ["Neue Startseite, neue Navigation und eine neue Schrift."],
  },
  {
    date: "2026-10-26",
    title: "Profile und Instagram",
    items: [
      "Moderatorenprofile neu gebaut: drei Aufbauten und eine eigene Farbe je Person.",
      "Unser Instagram-Profil ist verlinkt.",
      "Das Logo hat auf der Presseseite und im Browser-Tab keinen Hintergrund mehr.",
    ],
  },
  {
    date: "2026-10-25",
    title: "Webplayer, Playlist und neues Logo",
    items: [
      "Der Play-Knopf öffnet den Webplayer von lautstation.de.",
      "Die Playlist der letzten Tage steht direkt auf der Radio-Seite, der Sendeplan ist ein Link zu lautstation.de.",
      "Neues Logo: Play-Icon mit Blitz und Wortmarke.",
      "RadioAid 2026 als Event und Countdown auf der Startseite.",
      "News ohne Bild bekommen ein Titelbild nach Kategorie.",
      "Startseite und Unterseiten versprechen nur noch, was es gibt.",
    ],
  },
  {
    date: "2026-09-20",
    title: "Über uns und Beiträge",
    items: [
      "„Über uns“ überarbeitet, mit Zeitleiste bis heute und Hamburg als Ort.",
      "Beiträge über den Relaunch und die neue Seite.",
      "Vier Überläufe auf sehr schmalen Geräten behoben.",
      "Drei neue Seiten im Menü.",
    ],
  },
  {
    date: "2026-09-19",
    title: "Team, News und RadioAid",
    items: [
      "Moderatorenseite und News-Seite neu gestaltet, Profile mit mehr Inhalt.",
      "Der Sendeplan pausiert.",
      "RadioAid in der Navigation, mit eigenem Design und einer Zeitleiste der bisherigen Ausgaben.",
      "Neue Zeitleiste auf „Über uns“.",
      "Mobile Navigation repariert.",
    ],
  },
];
