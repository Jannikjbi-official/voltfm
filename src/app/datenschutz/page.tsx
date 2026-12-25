import type { Metadata } from "next";
import { PageHeader } from "@/components/common/page-header";
import { operator, site } from "@/lib/site";
import { isPlayerEmbedded } from "@/services/settings/player";

export const metadata: Metadata = {
  title: "Datenschutz",
  description: "Wie VoltFM mit deinen Daten umgeht.",
  alternates: { canonical: "/datenschutz" },
};

const SECTIONS = [
  { id: "verantwortlicher", label: "Verantwortlicher" },
  { id: "hosting", label: "Hosting und Auslieferung" },
  { id: "livestream-und-sendedaten-laut-fm", label: "Livestream und Sendedaten (laut.fm)" },
  { id: "playlist-der-letzten-tage-lautstation-de", label: "Playlist der letzten Tage (lautstation.de)" },
  { id: "cookies-und-lokale-speicherung", label: "Cookies und lokale Speicherung" },
  { id: "konto-und-anmeldung", label: "Konto und Anmeldung" },
  { id: "kontaktformular", label: "Kontaktformular" },
  { id: "gruesse", label: "Hörer-Grüße" },
  { id: "mitmach-widget", label: "Mitmach-Widget (VoltFM-Portal)" },
  { id: "vorschlaege-und-playlist-ideen", label: "Highlights aus dem Discord" },
  { id: "discord-bot-zentrale", label: "Unser Discord-Bot „VoltFM Zentrale“" },
  { id: "bilder-und-uploads-uploadthing", label: "Bilder und Uploads (UploadThing)" },
  { id: "eingesetzte-dienste-auf-einen-blick", label: "Eingesetzte Dienste auf einen Blick" },
  { id: "keine-automatisierte-entscheidungsfindung", label: "Keine automatisierte Entscheidungsfindung" },
  { id: "deine-rechte", label: "Deine Rechte" },
  { id: "loeschung-deines-kontos", label: "Löschung deines Kontos" },
  { id: "stand-und-hinweis", label: "Stand und Hinweis" },
] as const;

/** Inhaltsverzeichnis am Rand: auf dem Desktop mitlaufend, am Handy ausgeblendet. */
function Contents({ sections }: { sections: readonly { id: string; label: string }[] }) {
  return (
    <nav
      aria-label="Auf dieser Seite"
      className="surface-card hidden rounded-[var(--radius)] p-2 lg:sticky lg:top-[calc(var(--header-height)+1.75rem)] lg:col-span-4 lg:block xl:col-span-3"
    >
      <p className="px-3 pt-2 pb-3 font-meta text-muted">Auf dieser Seite</p>
      <ul className="well flex flex-col gap-px rounded-[3px] p-1">
        {sections.map((section, index) => (
          <li key={section.id}>
            <a
              href={`#${section.id}`}
              className="grid grid-cols-[1.75rem_minmax(0,1fr)] gap-2 rounded-[3px] px-2.5 py-2 text-sm leading-snug text-foreground transition-colors hover:bg-surface"
            >
              <span aria-hidden="true" className="font-dot text-xs leading-5 text-muted">
                {String(index + 1).padStart(2, "0")}
              </span>
              <span>{section.label}</span>
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export default async function DatenschutzPage() {
  const embedded = await isPlayerEmbedded();
  return (
    <>
      <PageHeader
        title="Datenschutzerklärung"
        description="Kurz gefasst: Wir sammeln so wenig wie möglich."
        breadcrumbs={[
          { href: "/", label: "Start" },
          { href: "/datenschutz", label: "Datenschutz" },
        ]}
      />

      <section className="shell pt-2">
        <div className="grid items-start gap-2 lg:grid-cols-12">
          <Contents sections={SECTIONS} />

          <article className="surface-card min-w-0 rounded-[var(--radius)] p-5 sm:p-10 lg:col-span-8 xl:col-span-9">
            <div className="vfm-prose max-w-[68ch] [&>h2:first-child]:mt-0 [&_h2]:scroll-mt-28">
              <h2 id="verantwortlicher">Verantwortlicher</h2>
              <p>
                Verantwortlich für die Datenverarbeitung auf dieser Website im Sinne
                der DSGVO ist:
              </p>
              <address className="well rounded-[var(--radius)] px-5 py-4 font-mono text-sm not-italic leading-relaxed">
                {operator.name}
                <br />
                {operator.street}
                <br />
                {operator.postalCode} {operator.city}
                <br />
                {operator.country}
                <br />
                E-Mail: <a href={`mailto:${operator.email}`}>{operator.email}</a>
              </address>
              {site.mailOutage && (
                <p className="rounded-[var(--radius)] border border-border border-l-4 border-l-warning bg-surface-secondary px-5 py-4 text-[0.9375rem] leading-relaxed">
                  Bitte nutze für Datenschutzanliegen genau diese Adresse. Unsere
                  Adressen auf voltfm.xyz und jannikjbi.de sind wegen eines
                  Serverausfalls derzeit nicht erreichbar.
                </p>
              )}

              <h2 id="hosting">Hosting und Auslieferung</h2>
              <p>
                <strong>Eigener Server:</strong> Diese Website, ihre Datenbank und unser
                Mailserver laufen auf einem eigenen Server in einem Rechenzentrum der{" "}
                <strong>GHOSTnet GmbH</strong>, Am Dachsbau 17, 65812 Bad Soden am
                Taunus, Deutschland. Die Daten bleiben in Deutschland. Beim Aufruf
                verarbeitet unser Server technisch notwendige Logdaten: IP-Adresse,
                Datum und Uhrzeit, abgerufene Seite, übertragene Datenmenge, Referrer
                und Browserkennung. Rechtsgrundlage ist Art. 6 Abs. 1 lit. f DSGVO —
                unser berechtigtes Interesse am sicheren und störungsfreien Betrieb.
                Die Daten werden nicht mit anderen Quellen zusammengeführt.
              </p>
              <p>
                <strong>Cloudflare:</strong> Bevor eine Anfrage unseren Server
                erreicht, läuft sie über das Netzwerk der Cloudflare, Inc., 101
                Townsend St, San Francisco, CA 94107, USA. Cloudflare schützt die Seite
                vor Angriffen und liefert sie schneller aus und verarbeitet dafür
                dieselben technischen Daten wie oben, insbesondere deine IP-Adresse.
                Rechtsgrundlage ist Art. 6 Abs. 1 lit. f DSGVO. Dabei kann es zu einer
                Übermittlung in die USA kommen; Cloudflare ist unter dem EU–US Data
                Privacy Framework zertifiziert und schließt ergänzend die
                Standardvertragsklauseln der EU-Kommission ab. Es gilt die{" "}
                <a href="https://www.cloudflare.com/privacypolicy/" target="_blank" rel="noreferrer noopener">
                  Datenschutzerklärung von Cloudflare
                </a>
                .
              </p>

              <h2 id="livestream-und-sendedaten-laut-fm">Livestream und Sendedaten (laut.fm)</h2>
              {/* Folgt dem Player-Schalter (src/services/settings/player.ts): Die Erklaerung muss
                  beschreiben, was die Seite gerade tatsaechlich tut. */}
              {embedded ? (
                <p>
                  Das Programm von VoltFM wird von der laut.fm GmbH ausgestrahlt.
                  Abgespielt wird es <strong>direkt auf dieser Website</strong>, in
                  einem Player, der beim Seitenwechsel weiterläuft. Für den
                  Datenschutz sind dabei zwei Vorgänge zu unterscheiden:
                </p>
              ) : (
                <p>
                  Das Programm von VoltFM wird von der laut.fm GmbH ausgestrahlt. Auf
                  dieser Website ist der Stream <strong>nicht eingebettet</strong> — wir
                  verlinken auf den Webplayer von lautstation.de, und die Wiedergabe
                  findet dort statt. Für den Datenschutz sind dabei zwei Vorgänge zu
                  unterscheiden:
                </p>
              )}

              <h3>1. Titel- und Sendungsinformationen (Server-zu-Server)</h3>
              <p>
                Was gerade läuft, welche Sendung on air ist und die Titelhistorie
                holen wir über die öffentliche Schnittstelle von laut.fm ab. Diese
                Abfrage stellt <strong>unser Server</strong>, nicht dein Browser.
                laut.fm erfährt dabei nur, dass unser Server anfragt — nicht, dass
                du gerade auf unserer Seite bist. Es werden also{" "}
                <strong>keine personenbezogenen Daten von dir</strong> an laut.fm
                übermittelt, und es wird dabei nichts auf deinem Gerät gespeichert.
              </p>
              <p>
                <strong>Cover:</strong> Die Bilder zu den Titeln sucht ebenfalls
                unser Server, über die öffentliche Suchschnittstelle von Apple
                (iTunes Search API), und holt sie dort ab. Dein Browser lädt sie über
                den Bildoptimierer unserer Website von voltfm.xyz, nicht von Apple.
                Apple erfährt dabei nicht, dass du die Seite besuchst.
              </p>

              {embedded ? (
                <>
                  <h3>2. Das Abspielen (Verbindung zu laut.fm)</h3>
                  <p>
                    Drückst du auf Play, verbindet sich dein Browser direkt mit dem
                    Streamserver von laut.fm und überträgt dabei deine IP-Adresse
                    und Browserkennung — ohne das geht ein Livestream technisch nicht.
                    Deshalb fragen wir beim ersten Abspielen ausdrücklich nach deiner
                    Einwilligung (Art. 6 Abs. 1 lit. a DSGVO). Ohne Zustimmung wird
                    keine Verbindung hergestellt. Du kannst sie im Player jederzeit
                    mit &bdquo;Verbindung trennen&ldquo; zurücknehmen, die Verbindung
                    endet dann sofort. Pausierst du, trennen wir sie spätestens nach
                    einer Minute. Für die Verarbeitung bei laut.fm gilt deren{" "}
                    <a href="https://laut.fm/pages/privacy" target="_blank" rel="noreferrer noopener">
                      Datenschutzerklärung
                    </a>
                    .
                  </p>
                  <p>
                    Titel, Interpret und Cover geben wir an die Mediensteuerung deines
                    Geräts weiter, damit sie auf dem Sperrbildschirm erscheinen. Das
                    passiert nur auf deinem Gerät, übertragen wird dabei nichts.
                  </p>
                  <p>
                    Der Link &bdquo;Auch im Webplayer von lautstation.de hören&ldquo;
                    öffnet lautstation.de in einem neuen Fenster, mit{" "}
                    <code>noreferrer</code>. Ab dem Klick gilt die{" "}
                    <a href="https://lautstation.de/?mode=datenschutz" target="_blank" rel="noreferrer noopener">
                      Datenschutzerklärung von lautstation.de
                    </a>
                    .
                  </p>
                </>
              ) : (
                <>
                  <h3>2. Der Klick auf &bdquo;hören&ldquo; (Weiterleitung)</h3>
                  <p>
                    Klickst du auf den Play-Button, verlässt du unsere Website, und in
                    einem neuen Fenster öffnet sich der Webplayer von lautstation.de,
                    einem privaten Verzeichnis für laut.fm-Stationen. Dein Browser lädt
                    dann die Seite von lautstation.de und den Stream von laut.fm und
                    überträgt dabei an beide deine IP-Adresse und Browserkennung —
                    technisch geht das nicht ohne. Das passiert ausschließlich, weil du
                    den Link bewusst anklickst; ohne diesen Klick wird nichts übertragen.
                    Wir öffnen den Link mit <code>noreferrer</code>, lautstation.de
                    erfährt also nicht, von welcher Seite du kommst. Ab dem Klick gelten
                    die Datenschutzerklärungen von{" "}
                    <a href="https://lautstation.de/?mode=datenschutz" target="_blank" rel="noreferrer noopener">
                      lautstation.de
                    </a>{" "}
                    und{" "}
                    <a href="https://laut.fm/pages/privacy" target="_blank" rel="noreferrer noopener">
                      laut.fm
                    </a>
                    , auf deren Inhalt wir keinen Einfluss haben.
                  </p>
                  <p>
                    Sollte die Wiedergabe künftig direkt auf dieser Seite stattfinden,
                    würde dein Browser die Verbindung schon beim Abspielen aufbauen. Dafür
                    ist in der Website bereits ein Einwilligungsdialog vorgesehen: Ohne
                    deine ausdrückliche Zustimmung (Art. 6 Abs. 1 lit. a DSGVO) wird keine
                    Verbindung hergestellt, und du kannst sie im Player jederzeit wieder
                    zurücknehmen.
                  </p>
                </>
              )}

              <h2 id="playlist-der-letzten-tage-lautstation-de">Playlist der letzten Tage (lautstation.de)</h2>
              <p>
                Auf der <a href="/radio">Radio-Seite</a> zeigen wir unter
                &bdquo;Was gerade lief&ldquo; alle Titel der letzten Tage. Die Liste stammt von lautstation.de, einem
                privaten Verzeichnis für laut.fm-Stationen, das weder zu VoltFM noch
                zu laut.fm gehört. Angezeigt wird sie über ein Widget von
                lautstation.de, und das lädt <strong>erst, wenn du auf
                &bdquo;Ganze Playlist laden&ldquo; klickst</strong>. Ab dann lädt dein
                Browser ein Skript und die Titelliste von cdn.lautstation.de und
                überträgt dabei deine IP-Adresse, die Browserkennung und den
                Zeitpunkt des Abrufs. Rechtsgrundlage ist deine Einwilligung (Art. 6
                Abs. 1 lit. a DSGVO), die du mit dem Klick erteilst. Ohne Klick wird
                keine Verbindung aufgebaut. Für die Verarbeitung bei lautstation.de
                gilt deren{" "}
                <a href="https://lautstation.de/?mode=datenschutz" target="_blank" rel="noreferrer noopener">
                  Datenschutzerklärung
                </a>
                .
              </p>

              <h2 id="cookies-und-lokale-speicherung">Cookies und lokale Speicherung</h2>
              <p>
                VoltFM setzt keine Tracking-, Analyse- oder Werbe-Cookies. Verwendet
                werden ausschließlich:
              </p>
              <ul>
                <li>
                  <strong>voltfm-theme</strong> — merkt sich, ob du das helle oder
                  dunkle Design gewählt hast.
                </li>
                <li>
                  <strong>voltfm-stream-consent</strong> — merkt sich, ob du der
                  Verbindung zu laut.fm zugestimmt hast. Ohne diesen Eintrag müsstest
                  du bei jedem Seitenaufruf erneut zustimmen.
                </li>
                <li>
                  <strong>voltfm-volume</strong> und <strong>voltfm-muted</strong> —
                  merken sich die eingestellte Lautstärke und ob du stummgeschaltet
                  hast.
                </li>
                <li>
                  <strong>voltfm-stream-redirect-ack</strong> — nur wenn du im
                  Hinweis vor dem Webplayer von lautstation.de &bdquo;Nicht mehr
                  fragen&ldquo; anhakst.
                </li>
                <li>
                  <strong>voltfm-lautstation-consent</strong> — nur wenn du beim
                  Laden der Playlist &bdquo;Nicht jedes Mal fragen&ldquo; anhakst.
                  Unter der Playlist kannst du das jederzeit zurücknehmen.
                </li>
                <li>
                  <strong>voltfm-advent-seed</strong> und{" "}
                  <strong>voltfm-advent-&lt;Jahr&gt;</strong> — nur wenn du den{" "}
                  <a href="/advent">Adventskalender</a> aufrufst. Im Speicher deines
                  Browsers liegt eine Zufallskennung, aus der sich deine eigene
                  Reihenfolge der Türen und ihre Inhalte ergeben, und welche Türen du
                  schon geöffnet hast. Die Kennung schickt dein Browser beim Öffnen des
                  Kalenders an unseren Server, damit er die passenden Inhalte
                  heraussucht; gespeichert wird sie dort nicht, und mit deinem Konto
                  verknüpfen wir sie nicht.
                </li>
                <li>
                  <strong>Sitzungs-Cookies</strong> — nur wenn du dich anmeldest, zur
                  Aufrechterhaltung deiner Sitzung. Diese sind technisch notwendig
                  (Art. 6 Abs. 1 lit. f DSGVO bzw. § 25 Abs. 2 Nr. 2 TDDDG).
                </li>
              </ul>

              <h2 id="konto-und-anmeldung">Konto und Anmeldung</h2>
              <p>
                Wenn du ein Konto erstellst, speichern wir Benutzername,
                Anzeigename, E-Mail-Adresse und einen Passwort-Hash (Klartext-Passwörter
                werden nie gespeichert). Rechtsgrundlage ist Art. 6 Abs. 1 lit. b
                DSGVO. Gespeichert werden sie in unserer eigenen Datenbank auf unserem
                Server in Deutschland (siehe „Hosting und Auslieferung“).
              </p>
              <p>
                <strong>Anmeldung über Discord:</strong> Meldest du dich über Discord
                an, erhalten wir von Discord (Discord Netherlands B.V.) deine
                Discord-ID, deinen Benutzernamen, deine dort hinterlegte E-Mail-Adresse
                und dein Profilbild. Wir verwenden diese Daten ausschließlich, um dein
                VoltFM-Konto anzulegen bzw. zu verknüpfen. Beim <em>Anmelden</em> wird ein
                bestehendes Konto nur dann automatisch verknüpft, wenn die
                E-Mail-Adresse übereinstimmt. Verknüpfst du Discord selbst in deinem
                Konto, darf die Discord-Adresse davon abweichen — du bist dabei ja
                bereits angemeldet.
              </p>
              <p>
                <strong>Passkeys:</strong> Bei einem Passkey wird nur der öffentliche
                Schlüssel auf unserem Server gespeichert. Der private Schlüssel
                verlässt dein Gerät nie.
              </p>

              <h2 id="kontaktformular">Kontaktformular</h2>
              <p>
                Die von dir eingegebenen Daten (Name, E-Mail-Adresse, Betreff,
                Nachricht) speichern wir zur Bearbeitung deiner Anfrage und senden
                sie als E-Mail an unser Postfach {site.stationEmail}. Das Postfach
                liegt auf unserem eigenen Mailserver; ein externer Maildienst ist
                nicht beteiligt.
                Rechtsgrundlage ist Art. 6 Abs. 1 lit. b bzw. f DSGVO. Die Nachrichten
                werden gelöscht, sobald die Anfrage abschließend bearbeitet ist und
                keine gesetzlichen Aufbewahrungspflichten entgegenstehen.
              </p>

              <h2 id="gruesse">Hörer-Grüße</h2>
              <p>
                Unter <a href="/gruesse">Grüße</a> kannst du mit deinem Konto einen kurzen Gruß
                schicken. Wir speichern dafür den Text, den Namen, den du dazu angibst, die
                Kennung deines Kontos und den Zeitpunkt; nach unserer Prüfung außerdem, wer ihn
                freigegeben oder abgelehnt hat. Öffentlich sichtbar sind nur Text, Name und
                Zeitpunkt, und erst nach Freigabe: auf der Seite Grüße und für zwei Wochen im
                Laufband der Startseite. Freigegebene Grüße schickt unser Bot außerdem mit Text,
                Name und Zeitpunkt in einen Kanal unseres Discord-Servers (Anbieter: Discord
                Netherlands B.V.); wird der Gruß bei uns gelöscht, löschen wir auch diese
                Nachricht. Die Kennung deines Kontos zeigen wir nie; sie dient
                dazu, Missbrauch zu verhindern und dir deine eigenen Grüße anzuzeigen. Du kannst
                jeden deiner Grüße dort jederzeit selbst löschen, freigegebene eingeschlossen.
                Rechtsgrundlage ist Art. 6 Abs. 1 lit. b DSGVO (du nutzt eine Funktion unserer
                Seite) und für die Missbrauchsabwehr Art. 6 Abs. 1 lit. f DSGVO. Gespeichert
                bleibt ein Gruß, bis du oder wir ihn löschen oder dein Konto gelöscht wird.
              </p>

              <h2 id="mitmach-widget">Mitmach-Widget (VoltFM-Portal)</h2>
              <p>
                Auf der Startseite, unter &bdquo;Team&ldquo; und unter &bdquo;Programm&ldquo;
                zeigen wir offene Stellen und den Weg zu einer eigenen Sendung aus
                unserem Mitmach-Portal ({new URL(site.portalUrl).host}). Das Portal
                ist ein eigenes Angebot von {site.name}, kein fremder Anbieter. Dein
                Browser lädt dafür ein Skript und öffentliche Daten von dieser
                Adresse; dabei sieht unser Portal-Server deine IP-Adresse und
                Browserkennung, wie bei jedem Seitenaufruf. Das Widget setzt keine
                Cookies und speichert nichts in deinem Browser. Rechtsgrundlage ist
                Art. 6 Abs. 1 lit. f DSGVO.
              </p>

              <h2 id="vorschlaege-und-playlist-ideen">Highlights aus dem Discord</h2>
              <p>
                Ideen, Feedback und Vorschläge nimmt voltfm.xyz nicht selbst entgegen. Der
                Knopf „Idee einreichen“ auf /mitmachen führt zum VoltFM-Portal
                (portal.voltfm.xyz); dort gilt dessen eigene Datenschutzerklärung.
              </p>
              <p>
                <strong>Highlights:</strong> Ist ein Highlights-Kanal in unserem Discord
                angebunden, liest unser Server auch dort Anzeigename, Text und Zeitpunkt
                der Nachrichten. In diesen Kanal schreibt voltfm.xyz nichts, ein Formular
                gibt es dafür nicht. Auf /highlights zeigen wir einzelne Nachrichten mit
                Anzeigename, Text und Datum, ebenfalls erst nach Freigabe durch das Team
                und ohne Profilbilder; wer nur erwähnt wird, erscheint nicht. Bilder und
                Anhänge aus dem Kanal laden wir nicht. Gespeichert wird auch hier nur,
                welche Nachricht freigegeben ist. Löschst du deine Nachricht im Discord,
                verschwindet sie nach kurzer Zeit auch hier. Rechtsgrundlage ist unser berechtigtes Interesse, Momente
                aus der Community zu zeigen (Art. 6 Abs. 1 lit. f DSGVO). Du kannst
                jederzeit widersprechen, am einfachsten über das Kontaktformular.
              </p>

              <h2 id="discord-bot-zentrale">Unser Discord-Bot &bdquo;VoltFM Zentrale&ldquo;</h2>
              <p>
                Auf unserem Discord-Server läuft unser eigener Bot. Welche seiner Funktionen
                eingeschaltet sind, entscheidet das Team. Er verarbeitet dort Nachrichten,
                um Kanalregeln durchzusetzen und Spiele auszuwerten. Auf unserem Server
                speichert er zu deiner Discord-ID:
              </p>
              <ul>
                <li>deine Punkte fürs Level, bis du den Discord verlässt,</li>
                <li>Verwarnungen mit Grund, Zeitpunkt und wer sie ausgesprochen hat, höchstens 12 Monate,</li>
                <li>deine Teilnahme an Gewinnspielen, bis 30 Tage nach dem Ende,</li>
                <li>wer im Zählspiel zuletzt dran war.</li>
              </ul>
              <p>
                Nachrichtentexte speichert er nicht auf unserem Server. In Kanälen auf Discord
                stehen aber, je nach Einstellung: im Log für das Team Beitritte, Austritte,
                Moderation sowie der Text bearbeiteter und gelöschter Nachrichten, im
                Ticket-Protokoll der Verlauf geschlossener Tickets, im Starboard Nachrichten mit
                vielen Sternen und im Vorschlagskanal deine Vorschläge. Wer in den als Falle
                gekennzeichneten Kanal schreibt, wird automatisch vom Server geworfen und kann
                danach wieder beitreten. Rechtsgrundlage ist für Spiele, Level, Tickets,
                Vorschläge und Gewinnspiele Art. 6 Abs. 1 lit. b DSGVO, für Moderation, Log und
                Starboard unser berechtigtes Interesse an einem sicheren und lebendigen Server
                (Art. 6 Abs. 1 lit. f DSGVO). Auskunft oder Löschung bekommst du über ein Ticket
                oder das Kontaktformular.
              </p>

              <h2 id="bilder-und-uploads-uploadthing">Bilder und Uploads (UploadThing)</h2>
              <p>
                Titel-, Cover- und Profilbilder liegen bei <strong>UploadThing</strong>
                (Ping Labs, Inc., USA). Ausgeliefert werden sie über unseren eigenen
                Server unter <code>/api/bilder/…</code>: Dein Browser verbindet sich
                beim Betrachten eines Bildes also mit voltfm.xyz, nicht mit
                UploadThing. Deine IP-Adresse wird dabei nicht an diesen Dienst
                übertragen. Hochladen können ausschließlich angemeldete Personen mit
                Redaktionsrechten.
              </p>
              <p>
                Ältere Bilder, die vor dieser Umstellung hochgeladen wurden, werden
                noch direkt von UploadThing geladen; dabei wird deine IP-Adresse an
                den Dienst übertragen. Rechtsgrundlage ist insoweit Art. 6 Abs. 1
                lit. f DSGVO.
              </p>

              <h2 id="eingesetzte-dienste-auf-einen-blick">Eingesetzte Dienste auf einen Blick</h2>
              <table className="vfm-table">
                <thead>
                  <tr>
                    <th>Dienst</th>
                    <th>Wofür</th>
                    <th>Sitz</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>GHOSTnet GmbH</td>
                    <td>Rechenzentrum für unseren Server (Website, Datenbank, E-Mail)</td>
                    <td>Deutschland</td>
                  </tr>
                  <tr>
                    <td>Cloudflare, Inc.</td>
                    <td>Schutz und schnellere Auslieferung der Website</td>
                    <td>USA</td>
                  </tr>
                  <tr>
                    <td>Ping Labs, Inc. (UploadThing)</td>
                    <td>Speichern von Bildern (Auslieferung über unseren Server)</td>
                    <td>USA</td>
                  </tr>
                  <tr>
                    <td>Discord Netherlands B.V.</td>
                    <td>Anmeldung mit Discord, Profilbilder, Highlights, freigegebene Grüße, unser Discord-Bot</td>
                    <td>Niederlande</td>
                  </tr>
                  <tr>
                    <td>laut.fm GmbH</td>
                    <td>Ausstrahlung des Programms</td>
                    <td>Deutschland</td>
                  </tr>
                </tbody>
              </table>

              <h2 id="keine-automatisierte-entscheidungsfindung">Keine automatisierte Entscheidungsfindung</h2>
              <p>
                Es findet kein Profiling und keine automatisierte Entscheidungsfindung
                im Sinne von Art. 22 DSGVO statt.
              </p>

              <h2 id="deine-rechte">Deine Rechte</h2>
              <p>
                Du hast das Recht auf Auskunft (Art. 15), Berichtigung (Art. 16),
                Löschung (Art. 17), Einschränkung der Verarbeitung (Art. 18),
                Datenübertragbarkeit (Art. 20) und Widerspruch (Art. 21). Erteilte
                Einwilligungen kannst du jederzeit mit Wirkung für die Zukunft
                widerrufen. Melde dich dafür unter{" "}
                <a href={`mailto:${operator.email}`}>{operator.email}</a> oder
                postalisch an die oben genannte Anschrift.
              </p>
              <p>
                Außerdem steht dir ein Beschwerderecht bei einer Aufsichtsbehörde zu,
                für uns ist das die Landesbeauftragte für den Datenschutz Niedersachsen.
              </p>

              <h2 id="loeschung-deines-kontos">Löschung deines Kontos</h2>
              <p>
                Du kannst dein Konto jederzeit unter <a href="/konto">Konto</a> löschen
                lassen oder uns eine formlose Nachricht schicken. Mit der Löschung
                entfernen wir alle zu deinem Konto gespeicherten Daten.
              </p>

              <h2 id="stand-und-hinweis">Stand und Hinweis</h2>
              <p className="well rounded-[var(--radius)] px-5 py-4 text-[0.9375rem] leading-relaxed">
                Dieser Text beschreibt die tatsächliche Datenverarbeitung von{" "}
                {site.name} zum Stand dieser Fassung. Er ersetzt keine Rechtsberatung.
              </p>
            </div>
          </article>
        </div>
      </section>
    </>
  );
}
