// /einrichten: schaltet jede Funktion einzeln ein. Alles ist aus, bis hier etwas eingetragen wird.
import { ChannelType as C, PermissionFlagsBits as P } from "discord.js";
import { TWITCH_BEREIT, youtubeFeed } from "./alarme.mjs";
import { STATISTIK, ticketPanel } from "./community.mjs";
import { LIEST_TEXT, data, env, hatRolle, karte, leise, plain, post, save } from "./kern.mjs";
import { jetztId } from "./moderation.mjs";

const FUNKTIONEN = {
  log: "Log", willkommen: "Willkommen", vorschlaege: "Vorschläge", level: "Level", starboard: "Starboard",
  changelog: "Changelog", ticketlog: "Ticket-Protokolle", zaehlen: "Zählspiel", honeypot: "Honeypot", sprache: "Eigene Sprachkanäle (Startkanal)",
};
const REGELN = { medien: "Nur Medien", befehle: "Nur Befehle", ohneanhang: "Keine Anhänge", loeschen: "Automatisch löschen" };
const auswahl = (o) => Object.entries(o).map(([value, name]) => ({ name, value }));
const NOETIG = { "Kanal ansehen": P.ViewChannel, "Nachrichten senden": P.SendMessages, "Nachrichten verwalten": P.ManageMessages, "Nachrichtenverlauf lesen": P.ReadMessageHistory };

/** Hinweis, wenn dem Bot im Kanal etwas fehlt. */
function fehlt(i, id) {
  const rechte = i.guild.channels.cache.get(id)?.permissionsFor(i.guild.members.me);
  const namen = Object.entries(NOETIG).filter(([, p]) => !rechte?.has(p)).map(([n]) => n);
  return namen.length ? `\n⚠️ Mir fehlt dort: ${namen.join(", ")}.` : "";
}
const textNoetig = () => (LIEST_TEXT ? "" : "\n⚠️ Das ruht, bis im Discord Developer Portal der „Message Content Intent“ an ist und der Bot neu startet.");

/** Discords eigenes AutoMod: blockt, bevor die Nachricht überhaupt erscheint. */
async function automod(i) {
  const an = i.options.getBoolean("an");
  const woerter = i.options.getString("woerter");
  if (woerter !== null) data.automod.woerter = woerter.split(",").map((w) => w.trim().slice(0, 60)).filter(Boolean).slice(0, 1000);
  save();
  const einladung = env("DISCORD_INVITE", "2wCxEHJ6VZ");
  const regeln = [
    { name: "VoltFM: Wörter und Einladungen", triggerType: 1, triggerMetadata: {
      keywordFilter: data.automod.woerter ?? [], regexPatterns: ["(?i)(discord\\.gg|discord(app)?\\.com/invite)/\\w+"],
      allowList: [`*${einladung}*`] } },
    { name: "VoltFM: Spam", triggerType: 3 },
    { name: "VoltFM: Beleidigungen", triggerType: 4, triggerMetadata: { presets: [2, 3] } },
    { name: "VoltFM: Massen-Erwähnungen", triggerType: 5, triggerMetadata: { mentionTotalLimit: 6, mentionRaidProtectionEnabled: true } },
  ];
  const da = await i.guild.autoModerationRules.fetch();
  const zeilen = [];
  for (const r of regeln) {
    const alt = da.find((d) => d.name === r.name);
    // Wortregeln darf es mehrere geben, von allen anderen Arten nur eine. Eine fremde bleibt, wie sie ist, höchstens geht sie an.
    const fremd = !alt && r.triggerType !== 1 && da.find((d) => d.triggerType === r.triggerType);
    if (!alt && !an && !fremd?.enabled) continue;
    const { triggerType, ...rest } = r;
    const body = { ...rest, enabled: an, actions: [{ type: 1 }, ...(data.kanal.log ? [{ type: 2, metadata: { channel: data.kanal.log } }] : [])] };
    try {
      if (fremd) {
        if (!fremd.enabled) await fremd.setEnabled(true);
        zeilen.push(an ? `✅ ${r.name}: Das übernimmt eure Regel „${plain(fremd.name)}“` : `🟢 „${plain(fremd.name)}“ ist eure eigene Regel und bleibt an`);
        continue;
      }
      await (alt ? alt.edit(body) : i.guild.autoModerationRules.create({ ...body, eventType: 1, triggerType }));
      zeilen.push(`${an ? "✅" : "⏹️"} ${r.name}`);
    } catch (e) { zeilen.push(`❌ ${r.name}: ${e.message.slice(0, 200)}`); }
  }
  return zeilen.join("\n") || "AutoMod war schon aus.";
}

/** Alles, was mehrfach vorkommen kann, als Liste zum Entfernen. */
const eintraege = (g) => [
  ...data.auto.map((a) => [`auto:${a.id}`, `Auto-Nachricht: ${a.text}`]),
  ...data.youtube.map((y) => [`youtube:${y.id}`, `YouTube: ${y.name}`]),
  ...data.twitch.map((t) => [`twitch:${t.name}`, `Twitch: ${t.name}`]),
  ...Object.entries(data.levelrollen).map(([l, r]) => [`level:${l}`, `Level ${l}: ${g.roles.cache.get(r)?.name ?? r}`]),
  ...data.autorollen.map((r) => [`rolle:${r}`, `Auto-Rolle: ${g.roles.cache.get(r)?.name ?? r}`]),
].map(([value, name]) => ({ value, name: name.slice(0, 100) }));

function entfernen(wert) {
  const [art, id] = wert.split(/:(.*)/s);
  const ohne = (liste, feld) => { data[liste] = data[liste].filter((x) => x[feld] !== id); };
  if (art === "auto") ohne("auto", "id");
  else if (art === "youtube") ohne("youtube", "id");
  else if (art === "twitch") ohne("twitch", "name");
  else if (art === "level") delete data.levelrollen[id];
  else if (art === "rolle") data.autorollen = data.autorollen.filter((r) => r !== id);
}

function uebersicht(i) {
  const zeilen = [
    ...Object.entries(FUNKTIONEN).map(([k, n]) => `${data.kanal[k] ? "🟢" : "⚪"} ${n}${data.kanal[k] ? `: <#${data.kanal[k]}>` : ""}`),
    `${data.ticket.kategorie ? "🟢" : "⚪"} Tickets${data.ticket.team ? `: Team <@&${data.ticket.team}>` : ""}`,
    ...Object.entries(data.regeln).map(([id, r]) => `🟢 <#${id}>: ${REGELN[r.art]}${r.minuten ? ` nach ${r.minuten} Minuten` : ""}`),
    ...Object.entries(data.statistik).map(([art, id]) => `🟢 Statistik ${STATISTIK[art][0]}: <#${id}>`),
    ...eintraege(i.guild).map((e) => `🟢 ${plain(e.name)}`),
    `-# Starboard ab ${data.sternzahl} ⭐ · Nachrichten lesen: ${LIEST_TEXT ? "ja" : "nein"} · Twitch-Zugang: ${TWITCH_BEREIT ? "ja" : "nein"}`,
  ];
  return zeilen.join("\n").slice(0, 2000);
}

const zuHoch = (rolle) => !rolle.editable && "Die Rolle kann ich nicht vergeben. Zieh meine Rolle in den Servereinstellungen darüber.";

const SUBS = {
  uebersicht,
  kanal(i) {
    const f = i.options.getString("funktion"), k = i.options.getChannel("kanal");
    if (!k) { delete data.kanal[f]; return `${FUNKTIONEN[f]} ist aus.`; }
    if ((k.type === C.GuildVoice) !== (f === "sprache")) return f === "sprache" ? "Dafür brauche ich einen Sprachkanal." : "Dafür brauche ich einen Textkanal.";
    data.kanal[f] = k.id;
    if (f === "honeypot") post(k.id, karte("## ⛔ Hier nicht schreiben\nDieser Kanal ist eine Falle für Spam-Bots. Wer hier schreibt, fliegt sofort vom Server.")).catch(() => {});
    return `${FUNKTIONEN[f]} läuft jetzt in <#${k.id}>.${f === "sprache" ? " Ich brauche dafür „Kanäle verwalten“ und „Mitglieder verschieben“." : fehlt(i, k.id)}${f === "zaehlen" ? textNoetig() : ""}`;
  },
  regel(i) {
    const k = i.options.getChannel("kanal"), art = i.options.getString("regel");
    if (art === "keine") { delete data.regeln[k.id]; return `<#${k.id}> hat keine Regel mehr.`; }
    const minuten = i.options.getInteger("minuten") ?? 60;
    data.regeln[k.id] = art === "loeschen" ? { art, minuten, ab: jetztId() } : { art };
    return `<#${k.id}>: ${REGELN[art]}${art === "loeschen" ? ` nach ${minuten} Minuten. Was jetzt schon dasteht, bleibt` : ""}.${fehlt(i, k.id)}${art === "loeschen" ? "" : textNoetig()}`;
  },
  willkommenstext(i) { data.willkommen = i.options.getString("text").replaceAll("\\n", "\n"); return "Gespeichert."; },
  autorolle(i) {
    const r = i.options.getRole("rolle");
    if (zuHoch(r)) return zuHoch(r);
    if (!data.autorollen.includes(r.id)) data.autorollen.push(r.id);
    return `Neue Mitglieder bekommen <@&${r.id}>. Wer schon da ist, spätestens in 6 Stunden.`;
  },
  levelrolle(i) {
    const r = i.options.getRole("rolle"), l = i.options.getInteger("level");
    if (zuHoch(r)) return zuHoch(r);
    data.levelrollen[l] = r.id;
    return `Ab Level ${l} gibt es <@&${r.id}>.`;
  },
  automod,
  async tickets(i) {
    const k = i.options.getChannel("kanal");
    Object.assign(data.ticket, { kategorie: i.options.getChannel("kategorie").id, team: i.options.getRole("team").id });
    await ticketPanel(k.id);
    return `Der Ticket-Knopf steht in <#${k.id}>. Ich brauche „Kanäle verwalten“ und „Rollen verwalten“. Protokolle gibt es erst mit /einrichten kanal, Ticket-Protokolle.`;
  },
  async statistik(i) {
    const art = i.options.getString("art");
    if (data.statistik[art]) return `Gibt es schon: <#${data.statistik[art]}>. Lösch den Kanal, wenn du ihn nicht mehr willst.`;
    const c = await i.guild.channels.create({ name: STATISTIK[art][0], type: C.GuildVoice, position: 0,
      permissionOverwrites: [{ id: i.guild.id, deny: [P.Connect] }, { id: i.client.user.id, allow: [P.Connect, P.ViewChannel, P.ManageChannels] }] });
    data.statistik[art] = c.id;
    return `<#${c.id}> ist da, die Zahl kommt innerhalb von 10 Minuten.`;
  },
  autonachricht(i) {
    const stunden = i.options.getNumber("stunden"), kanal = i.options.getChannel("kanal").id;
    data.auto.push({ id: i.id, kanal, stunden, text: i.options.getString("text").replaceAll("\\n", "\n"), naechste: Date.now() });
    return `Kommt gleich zum ersten Mal in <#${kanal}>, dann alle ${stunden} Stunden, solange dazwischen jemand schreibt.${fehlt(i, kanal)}`;
  },
  async youtube(i) {
    const id = i.options.getString("kanal-id").match(/UC[\w-]{22}/)?.[0];
    if (!id) return "Das ist keine Kanal-ID. Sie beginnt mit UC und steht bei YouTube unter „Kanal teilen“, „Kanal-ID kopieren“.";
    let feed;
    try { feed = await youtubeFeed(id); } catch (e) { return `Den Kanal konnte ich nicht lesen (${e.message}).`; }
    const kanal = i.options.getChannel("kanal").id;
    data.youtube = [...data.youtube.filter((y) => y.id !== id), { id, name: feed.name, kanal, rolle: i.options.getRole("ping")?.id, gesehen: feed.videos.map((v) => v.id) }];
    return `Neue Videos von ${plain(feed.name)} kommen nach <#${kanal}>.${fehlt(i, kanal)}`;
  },
  twitch(i) {
    const name = i.options.getString("name").trim().toLowerCase().replace(/^.*\//, "");
    if (!/^\w{3,25}$/.test(name)) return "Das ist kein Twitch-Name.";
    if (data.twitch.length >= 50) return "Mehr als 50 Twitch-Kanäle gehen nicht.";
    const kanal = i.options.getChannel("kanal").id;
    data.twitch = [...data.twitch.filter((t) => t.name !== name), { name, kanal, rolle: i.options.getRole("ping")?.id }];
    return `Geht ${plain(name)} live, steht es in <#${kanal}>.${fehlt(i, kanal)}${TWITCH_BEREIT ? "" : "\n⚠️ Es fehlen noch TWITCH_CLIENT_ID und TWITCH_CLIENT_SECRET in der .env auf dem Server."}`;
  },
  sterne(i) { data.sternzahl = i.options.getInteger("anzahl"); return `Ab ${data.sternzahl} ⭐ kommt eine Nachricht ins Starboard.`; },
  entfernen(i) {
    const wert = i.options.getString("eintrag");
    if (!eintraege(i.guild).some((e) => e.value === wert)) return "Wähl bitte einen Eintrag aus der Liste.";
    entfernen(wert);
    return "Entfernt.";
  },
};

async function einrichten(i) {
  if (!hatRolle(i, [])) return leise(i, "Einrichten können nur Admins.");
  await i.deferReply({ flags: 64 });
  const antwort = await SUBS[i.options.getSubcommand()](i);
  save();
  await i.editReply({ content: antwort, allowedMentions: { parse: [] } });
}

const TEXT = [C.GuildText, C.GuildAnnouncement];
const KANAL = { type: 7, name: "kanal", description: "In welchem Kanal?", required: true, channel_types: TEXT };
const ROLLE = { type: 8, name: "rolle", description: "Welche Rolle?", required: true };
const PING = { type: 8, name: "ping", description: "Diese Rolle benachrichtigen" };
const sub = (name, description, ...options) => ({ type: 1, name, description, options });
export const befehle = [{
  run: einrichten, vorschlaege: (i) => eintraege(i.guild),
  name: "einrichten", description: "Funktionen der Zentrale ein- und ausschalten (Admins)", default_member_permissions: String(P.Administrator),
  options: [
    sub("uebersicht", "Was ist an, was ist aus?"),
    sub("kanal", "Einer Funktion ihren Kanal geben",
      { type: 3, name: "funktion", description: "Welche Funktion?", required: true, choices: auswahl(FUNKTIONEN) },
      { ...KANAL, description: "Leer lassen schaltet die Funktion aus", required: false, channel_types: [...TEXT, C.GuildVoice] }),
    sub("regel", "Regel für einen Kanal", KANAL,
      { type: 3, name: "regel", description: "Welche Regel?", required: true, choices: auswahl({ ...REGELN, keine: "Keine Regel" }) },
      { type: 4, name: "minuten", description: "Nur bei „Automatisch löschen“ (Standard: 60)", min_value: 1, max_value: 10_080 }),
    sub("willkommenstext", "Text der Begrüßung ändern", { type: 3, name: "text", description: "{name} und {anzahl} werden ersetzt, \\n macht einen Umbruch", required: true, max_length: 1500 }),
    sub("autorolle", "Rolle für alle neuen Mitglieder", ROLLE),
    sub("levelrolle", "Rolle ab einem Level", { type: 4, name: "level", description: "Ab welchem Level?", required: true, min_value: 1, max_value: 200 }, ROLLE),
    sub("automod", "Discords AutoMod: Spam, Einladungen, Beleidigungen, Massen-Pings",
      { type: 5, name: "an", description: "Ein oder aus", required: true },
      { type: 3, name: "woerter", description: "Zusätzlich gesperrte Wörter, mit Komma getrennt", max_length: 3000 }),
    sub("tickets", "Ticket-Knopf posten",
      { ...KANAL, description: "Wo soll der Knopf stehen?" },
      { type: 7, name: "kategorie", description: "Wo entstehen die Tickets?", required: true, channel_types: [C.GuildCategory] },
      { type: 8, name: "team", description: "Wer bearbeitet Tickets?", required: true }),
    sub("statistik", "Sprachkanal mit Live-Zahl anlegen", { type: 3, name: "art", description: "Welche Zahl?", required: true, choices: Object.entries(STATISTIK).map(([value, [name]]) => ({ name, value })) }),
    sub("autonachricht", "Nachricht, die immer wieder kommt", KANAL,
      { type: 10, name: "stunden", description: "Alle wie viele Stunden?", required: true, min_value: 1, max_value: 720 },
      { type: 3, name: "text", description: "\\n macht einen Zeilenumbruch", required: true, max_length: 2000 }),
    sub("youtube", "Neue YouTube-Videos melden", { type: 3, name: "kanal-id", description: "Beginnt mit UC", required: true, max_length: 200 }, KANAL, PING),
    sub("twitch", "Melden, wenn jemand auf Twitch live geht", { type: 3, name: "name", description: "Twitch-Name oder Link", required: true, max_length: 100 }, KANAL, PING),
    sub("sterne", "Ab wie vielen ⭐ ins Starboard?", { type: 4, name: "anzahl", description: "Standard: 3", required: true, min_value: 1, max_value: 100 }),
    sub("entfernen", "Auto-Nachricht, Alarm oder Rolle entfernen", { type: 3, name: "eintrag", description: "Was soll weg?", required: true, autocomplete: true }),
  ],
}];
