// /spiel (Mathe, Flaggen, Zahlenfolgen, Hauptstädte, Buchstabensalat) und der Zähl-Kanal. Geantwortet wird einfach im Chat.
import { randomInt } from "node:crypto";
import { LIEST_TEXT, data, leise, log, save } from "./kern.mjs";
import { LAENDER } from "./laender.mjs";

const ZEIT = 45;
export const SPIEL_XP = 25;
const WOERTER = ("Radio Mikrofon Kopfhörer Lautsprecher Moderator Playlist Sendung Refrain Schlagzeug Gitarre Klavier Konzert Festival " +
  "Melodie Rhythmus Hamburg Studio Antenne Frequenz Verstärker Ohrwurm Trompete Orchester Strophe Discokugel Mischpult Schallplatte " +
  "Livestream Wunschsong Nachrichten Hitparade Tanzfläche Synthesizer Saxophon Applaus Zugabe Tournee Album Keyboard Geige").split(" ");
const aus = (a) => a[randomInt(a.length)];
export const norm = (t) => t.toLowerCase().replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss")
  .normalize("NFD").replace(/[^a-z0-9-]/g, "").replace(/(?<!^)-|-(?!\d)/g, "");

function mischen(wort) {
  const b = [...wort.toUpperCase()];
  do for (let i = b.length - 1; i > 0; i--) { const j = randomInt(i + 1); [b[i], b[j]] = [b[j], b[i]]; }
  while (b.join("") === wort.toUpperCase());
  return b.join(" ");
}

/** Jede Runde liefert die Frage und alle gültigen Antworten, die schönste zuerst. */
export const RUNDEN = {
  mathe() {
    const [a, b, c] = [randomInt(2, 13), randomInt(2, 13), randomInt(5, 60)];
    const [frage, wert] = aus([[`${a} × ${b} + ${c}`, a * b + c], [`${a} × ${b} − ${c}`, a * b - c], [`${a * b} ÷ ${a} + ${c}`, b + c], [`${c} + ${a * 7} − ${b}`, c + a * 7 - b]]);
    return [`🧮 Was ist **${frage}**?`, [String(wert)]];
  },
  flagge() { const l = aus(LAENDER); return [`Welches Land ist das?\n# ${l.flagge}`, l.land]; },
  hauptstadt() { const l = aus(LAENDER); return [`🏛️ Wie heißt die Hauptstadt von: **${l.land[0]}**?`, l.stadt]; },
  zahlenfolge() {
    const [a, d, q] = [randomInt(1, 20), randomInt(2, 13), randomInt(2, 4)];
    const f = aus([(n) => a + d * n, (n) => (a % 5 + 1) * q ** n, (n) => (n + d) ** 2, (n) => a + n * (n + 1) / 2 * q]);
    return [`🔢 Wie geht es weiter? **${[0, 1, 2, 3, 4].map(f).join(", ")}, …**`, [String(f(5))]];
  },
  buchstabensalat() { const w = aus(WOERTER); return [`🥗 Welches Wort steckt da drin?\n## ${mischen(w)}`, [w]]; },
};

const offen = new Map();
async function spiel(i) {
  if (!LIEST_TEXT) return leise(i, "Spiele gehen gerade nicht: Der Bot darf keine Nachrichten lesen (Message Content Intent).");
  if (offen.has(i.channelId)) return leise(i, "Hier läuft schon eine Runde.");
  const [frage, antworten] = RUNDEN[i.options.getString("art")]();
  const runde = { antworten, gueltig: new Set(antworten.map(norm)) };
  offen.set(i.channelId, runde);
  runde.timer = setTimeout(() => {
    offen.delete(i.channelId);
    i.followUp(`⏰ Zeit um. Richtig wäre **${antworten[0]}** gewesen.`).catch((e) => log("[spiel]", e.message));
  }, ZEIT * 1000);
  try { await i.reply(`${frage}\n-# ${ZEIT} Sekunden, einfach in den Chat schreiben.`); }
  catch (e) { clearTimeout(runde.timer); offen.delete(i.channelId); throw e; }
}

/** true, wenn die Nachricht eine Runde gewonnen hat. */
export function geraten(m) {
  const runde = offen.get(m.channelId);
  if (!runde?.gueltig.has(norm(m.content))) return false;
  clearTimeout(runde.timer); offen.delete(m.channelId);
  m.reply(`🎉 Richtig, **${runde.antworten[0]}**!${data.kanal.level ? ` Dafür gibt es ${SPIEL_XP} XP.` : ""}`).catch((e) => log("[spiel]", e.message));
  return true;
}

/** Zähl-Kanal: immer eins weiter, nie zweimal dieselbe Person. Alles, was keine Zahl ist, bleibt unbeachtet. */
export function zaehlen(m) {
  if (m.channelId !== data.kanal.zaehlen || !/^\d{1,9}$/.test(m.content.trim())) return;
  const z = data.zaehlen;
  const zahl = Number(m.content);
  const doppelt = z.von === m.author.id;
  save();
  if (zahl === z.zahl + 1 && !doppelt) {
    Object.assign(z, { zahl, von: m.author.id, rekord: Math.max(z.rekord ?? 0, zahl) });
    return m.react(zahl % 100 ? "✅" : "💯").catch(() => {});
  }
  const text = `💥 ${doppelt ? "Zweimal hintereinander zählen gilt nicht" : `Nach ${z.zahl} kommt ${z.zahl + 1}`}. Es geht wieder bei **1** los. Rekord: ${z.rekord ?? 0}.`;
  Object.assign(z, { zahl: 0, von: null });
  m.reply(text).catch((e) => log("[zählen]", e.message));
}

export const befehle = [{
  run: spiel,
  name: "spiel", description: "Eine schnelle Runde im Chat, wer zuerst richtig antwortet, gewinnt",
  options: [{ type: 3, name: "art", description: "Welches Spiel?", required: true, choices: [
    { name: "Mathe", value: "mathe" }, { name: "Flaggen", value: "flagge" }, { name: "Hauptstädte", value: "hauptstadt" },
    { name: "Zahlenfolgen", value: "zahlenfolge" }, { name: "Buchstabensalat", value: "buchstabensalat" }] }],
}];
