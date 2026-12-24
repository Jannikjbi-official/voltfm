// VoltFM Zentrale: pflegt die Song-Karte in #läuft-gerade, zeigt den laufenden Song als Status,
// gibt jedem Mitglied die Grundrolle, kündigt mit /live an, wer gerade on air ist,
// postet mit /ankuendigung Ankündigungen als Karte und reagiert in den News-Kanälen auf jeden Beitrag.
// In Sprachkanäle geht sie nicht: Das Radio dort spielt ein anderer Bot.
// Eine Gateway-Verbindung für alles.
import {
  ActionRowBuilder, ActivityType, ChannelType, Client, Events, GatewayIntentBits, MessageFlags, ModalBuilder,
  PermissionFlagsBits, TextInputBuilder, TextInputStyle,
} from "discord.js";

const env = (k, d = "") => (process.env[k] ?? d).trim().replace(/^['"]|['"]$/g, "");
const TOKEN = env("DISCORD_BOT_TOKEN");
const GUILD = env("GUILD_ID");
const STATION = env("LAUTFM_STATION", "jannikjbi");
const NOW_CHANNEL = env("NOW_PLAYING_CHANNEL_ID");
const SITE_API = env("SITE_API_URL", "http://voltfm:3000");
/** /live: Hier landet die Ankündigung, nur diese Rollen dürfen sie auslösen, diese Rolle wird angepingt. */
const LIVE_CHANNEL = env("LIVE_CHANNEL_ID");
const LIVE_ROLES = env("LIVE_ROLE_IDS").split(",").map((r) => r.trim()).filter(Boolean);
const LIVE_PING = env("LIVE_PING_ROLE_ID");
/** /ankuendigung: wer darf, wohin standardmäßig, welche Ping-Rollen zur Auswahl stehen ({"Name":"<rollen-id>"}). */
const ANNOUNCE_ROLES = env("ANNOUNCE_ROLE_IDS").split(",").map((r) => r.trim()).filter(Boolean);
const ANNOUNCE_CHANNEL = env("ANNOUNCE_CHANNEL_ID");
/** Hierhin postet /ankuendigung nie, z. B. #sender-news: Dort kommen nur die Beiträge der Website. */
const ANNOUNCE_BLOCKED = env("ANNOUNCE_BLOCKED_CHANNEL_IDS").split(",").map((c) => c.trim()).filter(Boolean);
let ANNOUNCE_PINGS = {};
try { ANNOUNCE_PINGS = JSON.parse(process.env.ANNOUNCE_PINGS || "{}"); } catch { console.warn("ANNOUNCE_PINGS ist kein gültiges JSON"); }
/** Unter jeden Beitrag in diesen Kanälen setzt der Bot diese Reaktionen. Eigene Server-Emojis als „name:id“. */
const REACT_CHANNELS = env("REACT_CHANNEL_IDS").split(",").map((c) => c.trim()).filter(Boolean);
const REACT_EMOJIS = env("REACT_EMOJIS").split(",").map((e) => e.trim()).filter(Boolean);
const ROLES = env("AUTOROLE_IDS").split(",").map((r) => r.trim()).filter(Boolean);
/** Feste Rollen für bestimmte Personen, z. B. {"<user-id>":["<rollen-id>"]} – beim Beitritt und beim Abgleich. */
let USER_ROLES = {};
try { USER_ROLES = JSON.parse(process.env.USER_ROLES || "{}"); } catch { console.warn("USER_ROLES ist kein gültiges JSON"); }
const log = (...a) => console.log(new Date().toISOString(), ...a);

if (!TOKEN) { console.warn("DISCORD_BOT_TOKEN fehlt – warte."); await new Promise(() => {}); }

const client = new Client({
  intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMembers, GatewayIntentBits.GuildMessages],
});

/* ---------- Status: laufender Song und Hinweise ---------- */
/** Der laufende Song: zuerst von der Website (mit Cover, Verlauf, Hörern), sonst direkt von laut.fm. */
async function nowPlaying() {
  try {
    const r = await fetch(`${SITE_API}/api/radio/now`, { signal: AbortSignal.timeout(8000) });
    if (r.ok) {
      const j = await r.json();
      const n = j?.nowPlaying;
      if (n?.title) {
        const history = (j.history ?? [])
          .filter((h) => h?.title && !(h.title === n.title && h.artist === n.artist))
          .slice(0, 3);
        return { title: n.title, artist: n.artist ?? "", album: n.album, year: n.releaseYear, cover: n.coverUrl,
          startedAt: n.startedAt, history, listeners: j.listeners };
      }
    }
  } catch {}
  try {
    const r = await fetch(`https://api.laut.fm/station/${STATION}/current_song`, { signal: AbortSignal.timeout(8000) });
    if (!r.ok) return null;
    const s = await r.json();
    if (!s?.title) return null;
    return { title: s.title, artist: s?.artist?.name ?? "", album: s.album, year: s.releaseyear, cover: null,
      startedAt: s.started_at, history: [], listeners: null };
  } catch { return null; }
}
async function currentSong() {
  const s = await nowPlaying();
  const text = s ? [s.artist, s.title].filter(Boolean).join(" – ") : "";
  return text ? text.slice(0, 120) : null;
}

/* ---------- #läuft-gerade: genau eine Karte, die bei jedem Songwechsel bearbeitet wird ---------- */
const md = (t) => String(t ?? "").replace(/([\\*_`~|>#\[\]()-])/g, "\\$1");
const unix = (iso) => Math.floor((Date.parse(iso) || Date.now()) / 1000);
let nowMessageId = null;
let lastCardKey = null;

function nowPlayingCard(s) {
  const meta = [s.album, s.year].filter(Boolean).map(md).join(" · ");
  const text = `## ${md(s.title)}\n${s.artist ? `von **${md(s.artist)}**` : ""}${meta ? `\n-# ${meta}` : ""}`;
  const head = `-# 🔴 Live auf VoltFM · seit <t:${unix(s.startedAt)}:t>` +
    (Number.isFinite(s.listeners) ? ` · 🎧 ${s.listeners} ${s.listeners === 1 ? "hört" : "hören"} zu` : "");
  const before = s.history.length
    ? s.history.map((h) => `<t:${unix(h.startedAt)}:t> ${md(h.artist)} – ${md(h.title)}`).join("\n")
    : null;
  return {
    flags: 1 << 15,
    allowed_mentions: { parse: [] },
    components: [{
      type: 17, accent_color: 0xffd60a,
      components: [
        { type: 10, content: head },
        s.cover
          ? { type: 9, components: [{ type: 10, content: text }], accessory: { type: 11, media: { url: s.cover } } }
          : { type: 10, content: text },
        ...(before ? [{ type: 14, divider: true, spacing: 1 }, { type: 10, content: `### Davor\n${before}` }] : []),
        { type: 1, components: [
          { type: 2, style: 5, label: "Radio hören", emoji: { name: "📻" }, url: `https://lautstation.de/?station=${STATION}` },
          { type: 2, style: 5, label: "Mehr auf voltfm.xyz", emoji: { name: "🎧" }, url: "https://voltfm.xyz/radio" },
        ] },
      ],
    }],
  };
}

/** Beim Start: die neueste eigene Karte weiterverwenden, ältere eigene Nachrichten löschen. */
async function adoptNowMessage() {
  try {
    const msgs = await client.rest.get(`/channels/${NOW_CHANNEL}/messages?limit=100`);
    const mine = msgs.filter((m) => m.author?.id === client.user.id);
    nowMessageId = mine[0]?.id ?? null;
    for (const m of mine.slice(1)) {
      try { await client.rest.delete(`/channels/${NOW_CHANNEL}/messages/${m.id}`); } catch {}
    }
    if (mine.length > 1) log(`[läuft-gerade] ${mine.length - 1} alte Nachricht(en) aufgeräumt`);
  } catch (e) { log("[läuft-gerade] Kanal nicht lesbar:", e.message); }
}

async function updateNowPlaying() {
  if (!NOW_CHANNEL) return;
  const s = await nowPlaying();
  if (!s) return;
  const key = `${s.artist}|${s.title}|${s.listeners}`;
  if (key === lastCardKey) return;
  const body = nowPlayingCard(s);
  try {
    if (nowMessageId) {
      try {
        await client.rest.patch(`/channels/${NOW_CHANNEL}/messages/${nowMessageId}`, { body });
      } catch (e) {
        if (e?.status !== 404) throw e;
        nowMessageId = null; // Karte wurde gelöscht: neu anlegen
      }
    }
    if (!nowMessageId) {
      const m = await client.rest.post(`/channels/${NOW_CHANNEL}/messages`, { body });
      nowMessageId = m.id;
    }
    if (!lastCardKey?.startsWith(`${s.artist}|${s.title}|`)) log("[läuft-gerade] Karte:", `${s.artist} – ${s.title}`);
    lastCardKey = key;
  } catch (e) { log("[läuft-gerade] Karte nicht aktualisiert:", e.message); }
}

const ROTATION = [
  async () => { const s = await currentSong(); return s && { type: ActivityType.Listening, name: s }; },
  async () => ({ type: ActivityType.Custom, name: "Status", state: "📻 Rund um die Uhr live auf voltfm.xyz" }),
  async () => ({ type: ActivityType.Custom, name: "Status", state: "📰 Neues gibt's auf voltfm.xyz/news" }),
];
let turn = 0;
async function tick() {
  for (let i = 0; i < ROTATION.length; i++) {
    const activity = await ROTATION[turn++ % ROTATION.length]();
    if (activity) { client.user.setPresence({ status: "online", activities: [activity] }); return; }
  }
}

/* ---------- Grundrolle für alle ---------- */
async function giveRoles(member) {
  if (member.user.bot || member.guild.id !== GUILD) return false;
  const wanted = [...ROLES, ...(USER_ROLES[member.id] ?? [])];
  const missing = wanted.filter((r) => !member.roles.cache.has(r));
  if (!missing.length) return false;
  try { await member.roles.add(missing, "Automatische Rollen (VoltFM Zentrale)"); return true; }
  catch (e) { log(`[rollen] ${member.user.tag}:`, e.message); return false; }
}
async function sweep() {
  try {
    const guild = await client.guilds.fetch(GUILD);
    const members = await guild.members.fetch();
    let n = 0;
    for (const m of members.values()) if (await giveRoles(m)) n++;
    log(`[rollen] ${n} von ${members.size} Mitgliedern ergänzt`);
  } catch (e) { log("[rollen] Durchlauf fehlgeschlagen:", e.message); }
}
client.on(Events.GuildMemberAdd, async (m) => { if (await giveRoles(m)) log(`[rollen] ${m.user.tag} beigetreten, Rolle vergeben`); });

/* ---------- /live: jetzt on air, Sendung vorbei, Sendung planen – alles im On-Air-Kanal ---------- */
const LIVE_COOLDOWN_MS = 30 * 60 * 1000;
const lastLive = new Map();
/** Wie md, und dazu keine Erwähnungen aus dem Text der Moderatoren. */
const plain = (t) => md(t).replace(/[<@:]/g, "\\$&");

// Thema: Vorschläge zum Aufklappen (Autovervollständigung), eigener Text geht trotzdem.
const TOPIC_OPTION = { type: 3, name: "thema", description: "Worum geht es? Vorschlag wählen oder selbst tippen", required: false, max_length: 150, autocomplete: true };
const LIVE_TOPICS = env("LIVE_TOPICS", "Weihnachts-Special,Charts,Deutschrap,Pop,EDM,Wunschsendung,Talk,Throwback,Neuheiten,Chill,Party,Gaming-Abend")
  .split(",").map((t) => t.trim()).filter(Boolean);
const PERSON_OPTION = { type: 6, name: "person", description: "Wer moderiert (leer lassen = du)", required: false };
const LIVE_COMMAND = {
  name: "live",
  description: "Deine Sendung bei VoltFM: start, planen oder ende – den Rest macht der Bot",
  options: [
    { type: 1, name: "start", description: "Jetzt on air: Der Bot kündigt die Sendung an", options: [PERSON_OPTION, TOPIC_OPTION] },
    { type: 1, name: "ende", description: "Sendung vorbei: Die Live-Karte wird zu „Sendung vorbei“", options: [PERSON_OPTION] },
    { type: 1, name: "planen", description: "Eine Sendung ankündigen, mit Event im Discord", options: [
      { type: 3, name: "datum", description: "Tag, z. B. 27.12. oder 27.12.2026", required: true, max_length: 10 },
      { type: 3, name: "uhrzeit", description: "Beginn in Senderzeit, z. B. 20:00", required: true, max_length: 5 },
      PERSON_OPTION,
      { type: 4, name: "dauer", description: "Wie viele Stunden (Standard: 2)", required: false, min_value: 1, max_value: 12 },
      TOPIC_OPTION,
    ] },
  ],
};
const PLAN_MAX_DAYS = 60;
const ENDED_COLOR = 0x5c5f66;

/** Senderzeit (Europe/Berlin) ohne Zeitzonen-Datenbank: MEZ, von letztem März- bis letztem Oktobersonntag MESZ. */
function berlinOffsetMinutes(utcMs) {
  const y = new Date(utcMs).getUTCFullYear();
  const lastSunday = (month) => { const t = new Date(Date.UTC(y, month + 1, 0, 1)); t.setUTCDate(t.getUTCDate() - t.getUTCDay()); return t.getTime(); };
  return utcMs >= lastSunday(2) && utcMs < lastSunday(9) ? 120 : 60;
}

/** „27.12.“ + „20:00“ → Zeitpunkt (ms), oder ein Satz, was nicht passt. Ohne Jahr: das nächste passende. */
function parsePlanTime(datum, uhrzeit, now = Date.now()) {
  const d = String(datum).trim().match(/^(\d{1,2})\.(\d{1,2})\.?(\d{2}|\d{4})?$/);
  if (!d) return "Das Datum bitte so: 27.12. oder 27.12.2026";
  const t = String(uhrzeit).trim().match(/^(\d{1,2})(?:[:.](\d{2}))?$/);
  if (!t) return "Die Uhrzeit bitte so: 20:00";
  const [day, month, hour, minute] = [Number(d[1]), Number(d[2]), Number(t[1]), Number(t[2] ?? 0)];
  if (hour > 23 || minute > 59) return "Die Uhrzeit gibt es nicht.";
  const at = (year) => {
    const wall = Date.UTC(year, month - 1, day, hour, minute);
    const check = new Date(wall);
    if (check.getUTCMonth() !== month - 1 || check.getUTCDate() !== day) return null;
    return wall - berlinOffsetMinutes(wall - 60 * 60_000) * 60_000;
  };
  const thisYear = new Date(now + berlinOffsetMinutes(now) * 60_000).getUTCFullYear();
  let when = d[3] ? at(d[3].length === 2 ? 2000 + Number(d[3]) : Number(d[3])) : at(thisYear);
  if (when === null) return "Das Datum gibt es nicht.";
  if (!d[3] && when < now - 60 * 60_000) when = at(thisYear + 1);
  if (when === null) return "Das Datum gibt es nicht.";
  if (when < now) return "Der Zeitpunkt ist schon vorbei.";
  if (when > now + PLAN_MAX_DAYS * 86_400_000) return `Planen geht höchstens ${PLAN_MAX_DAYS} Tage im Voraus.`;
  return when;
}

function planCard(userId, topic, avatarUrl, startMs, endMs, eventUrl) {
  const start = Math.floor(startMs / 1000);
  const text = [
    "# 📅 Sendung geplant",
    `<@${userId}> ist am <t:${start}:F> live bei VoltFM.`,
    ...(topic ? [`> ${plain(topic)}`] : []),
    `-# <t:${start}:R> · bis <t:${Math.floor(endMs / 1000)}:t>`,
  ].join("\n");
  return {
    flags: 1 << 15,
    allowed_mentions: { parse: [] },
    components: [{
      type: 17, accent_color: 0xffd60a,
      components: [
        avatarUrl
          ? { type: 9, components: [{ type: 10, content: text }], accessory: { type: 11, media: { url: avatarUrl } } }
          : { type: 10, content: text },
        { type: 12, items: [{ media: { url: ANNOUNCE_BANNER.url }, description: ANNOUNCE_BANNER.alt }] },
        { type: 1, components: [
          ...(eventUrl ? [{ type: 2, style: 5, label: "Zum Event (Interessiert)", emoji: { name: "📅" }, url: eventUrl }] : []),
          { type: 2, style: 5, label: "voltfm.xyz", emoji: { name: "🎧" }, url: "https://voltfm.xyz/radio" },
        ] },
      ],
    }],
  };
}

/** Die eigenen Karten im On-Air-Kanal, neueste zuerst. So überlebt alles einen Neustart des Bots. */
async function ownLiveMessages() {
  const messages = await client.rest.get(`/channels/${LIVE_CHANNEL}/messages?limit=50`);
  return messages.filter((m) => m.author?.id === client.user.id);
}
const allText = (m) => JSON.stringify(m.components ?? []);
const isOpenLiveCard = (m, userId) => allText(m).includes(`<@${userId}> moderiert gerade bei VoltFM.`);
const planEventId = (m, userId) =>
  allText(m).includes(`<@${userId}> ist am`) ? allText(m).match(new RegExp(`discord\\.com/events/${GUILD}/(\\d+)`))?.[1] ?? null : null;

/** Macht aus der Live-Karte „Sendung vorbei“: grau, ohne Ping, ohne „Läuft gerade“, mit Start- und Endzeit. */
function endedComponents(components) {
  const now = Math.floor(Date.now() / 1000);
  const fix = (text) => text
    .replace(/^#{1,2} 🔴 Jetzt live on air/m, "# ⚫ Sendung vorbei")
    .replace("moderiert gerade bei VoltFM.", "hat bei VoltFM moderiert. Danke fürs Zuhören!")
    .replace(/-# seit <t:(\d+):t>/, `-# <t:$1:t> bis <t:${now}:t>`);
  const walk = (list) => list.flatMap((c, i, all) => {
    if (c.type === 10 && /^<@&\d+>$/.test(c.content.trim())) return []; // Ping-Zeile
    if (c.type === 10 && c.content.startsWith("### 🎵 Läuft gerade")) return [];
    if (c.type === 14 && all[i + 1]?.type === 10 && all[i + 1].content.startsWith("### 🎵 Läuft gerade")) return [];
    if (c.type === 1) {
      const buttons = c.components.filter((b) => b.label !== "Jetzt reinhören");
      return buttons.length ? [{ ...c, components: buttons }] : [];
    }
    const out = { ...c };
    if (out.type === 10) out.content = fix(out.content);
    if (out.type === 17) out.accent_color = ENDED_COLOR;
    if (Array.isArray(out.components)) out.components = walk(out.components);
    return [out];
  });
  return walk(components);
}

/** Setzt ein Discord-Event dieser Person auf „läuft“ (2) oder „beendet“ (3), wenn es gerade passt. */
async function moveEvent(messages, userId, toStatus) {
  for (const m of messages) {
    const id = planEventId(m, userId);
    if (!id) continue;
    try {
      const event = await client.rest.get(`/guilds/${GUILD}/scheduled-events/${id}`);
      const start = Date.parse(event.scheduled_start_time);
      const fits = toStatus === 2
        ? event.status === 1 && start <= Date.now() + 60 * 60_000 && start >= Date.now() - 6 * 60 * 60_000
        : event.status === 2;
      if (!fits) continue;
      await client.rest.patch(`/guilds/${GUILD}/scheduled-events/${id}`, { body: { status: toStatus } });
      log(`[live] Event ${id} ${toStatus === 2 ? "gestartet" : "beendet"}`);
      return true;
    } catch (e) { if (e?.status !== 404) log(`[live] Event ${id}:`, e.message); }
  }
  return false;
}

/** Wer moderiert: die gewählte Person, sonst wer den Befehl schreibt. */
function hostOf(interaction) {
  const user = interaction.options.getUser("person") ?? interaction.user;
  const member = interaction.options.getMember("person") ?? (user.id === interaction.user.id ? interaction.member : null);
  const self = user.id === interaction.user.id;
  return {
    user, self,
    name: member?.displayName ?? member?.nick ?? user.globalName ?? user.username,
    // Server-Profilbild, falls gesetzt, sonst das normale Discord-Profilbild.
    avatar: (typeof member?.displayAvatarURL === "function" ? member : user).displayAvatarURL({ extension: "png", size: 512 }),
    /** Für die Antworten: „du“ oder die Erwähnung der Person. */
    who: self ? "du" : `<@${user.id}>`,
  };
}

async function liveNow(interaction, reply) {
  const host = hostOf(interaction);
  if (host.user.bot) return reply("Bots moderieren bei uns nicht.");
  const since = Date.now() - (lastLive.get(host.user.id) ?? 0);
  if (since < LIVE_COOLDOWN_MS) {
    return reply(`${host.self ? "Du bist" : `${host.who} ist`} gerade schon eingetragen. Wieder möglich in ${Math.ceil((LIVE_COOLDOWN_MS - since) / 60000)} Minuten, oder vorher mit /live ende.`);
  }
  await interaction.deferReply({ flags: MessageFlags.Ephemeral });
  const topic = interaction.options.getString("thema")?.trim() || null;
  const song = await nowPlaying().catch(() => null);
  await client.rest.post(`/channels/${LIVE_CHANNEL}/messages`, { body: liveCard(host.user.id, topic, host.avatar, song) });
  lastLive.set(host.user.id, Date.now());
  log(`[live] ${host.user.tag} ist on air${host.self ? "" : ` (eingetragen von ${interaction.user.tag})`}${topic ? `: ${topic}` : ""}`);
  const started = await moveEvent(await ownLiveMessages().catch(() => []), host.user.id, 2);
  await interaction.editReply(`Angekündigt in <#${LIVE_CHANNEL}>${host.self ? "" : ` für ${host.who}`}${started ? ", das geplante Event läuft jetzt" : ""}. Viel Spaß in der Sendung.`);
}

async function liveEnd(interaction) {
  const host = hostOf(interaction);
  await interaction.deferReply({ flags: MessageFlags.Ephemeral });
  const messages = await ownLiveMessages();
  const card = messages.find((m) => isOpenLiveCard(m, host.user.id));
  const ended = await moveEvent(messages, host.user.id, 3);
  if (!card) {
    if (ended) return interaction.editReply(`Das Event ist beendet. Eine offene Live-Karte ${host.self ? "von dir" : `von ${host.who}`} habe ich nicht gefunden.`);
    return interaction.editReply(`${host.self ? "Du bist" : `${host.who} ist`} gerade nicht als live eingetragen.`);
  }
  await client.rest.patch(`/channels/${LIVE_CHANNEL}/messages/${card.id}`, {
    body: { components: endedComponents(card.components), allowed_mentions: { parse: [] } },
  });
  lastLive.delete(host.user.id);
  log(`[live] ${host.user.tag}: Sendung vorbei${host.self ? "" : ` (eingetragen von ${interaction.user.tag})`}`);
  await interaction.editReply(`Eingetragen: Sendung vorbei${host.self ? "" : ` bei ${host.who}`}${ended ? ", das Event ist beendet" : ""}. Danke für die Sendung.`);
}

async function livePlan(interaction, reply) {
  const when = parsePlanTime(interaction.options.getString("datum"), interaction.options.getString("uhrzeit"));
  if (typeof when === "string") return reply(when);
  const host = hostOf(interaction);
  if (host.user.bot) return reply("Bots moderieren bei uns nicht.");
  await interaction.deferReply({ flags: MessageFlags.Ephemeral });
  const hours = interaction.options.getInteger("dauer") ?? 2;
  const end = when + hours * 60 * 60_000;
  const topic = interaction.options.getString("thema")?.trim() || null;
  const name = host.name;
  let eventUrl = null;
  try {
    const event = await client.rest.post(`/guilds/${GUILD}/scheduled-events`, { body: {
      name: `${name} live bei VoltFM${topic ? `: ${topic}` : ""}`.slice(0, 100),
      description: `${topic ? `${topic}\n\n` : ""}Live bei VoltFM, zu hören auf voltfm.xyz.`.slice(0, 1000),
      privacy_level: 2,
      entity_type: 3,
      entity_metadata: { location: "voltfm.xyz" },
      scheduled_start_time: new Date(when).toISOString(),
      scheduled_end_time: new Date(end).toISOString(),
    } });
    eventUrl = `https://discord.com/events/${GUILD}/${event.id}`;
  } catch (e) { log("[live] Event nicht angelegt:", e?.status ?? "", e.message); }
  await client.rest.post(`/channels/${LIVE_CHANNEL}/messages`, { body: planCard(host.user.id, topic, host.avatar, when, end, eventUrl) });
  log(`[live] ${host.user.tag}: geplant ${new Date(when).toISOString()}${host.self ? "" : ` (von ${interaction.user.tag})`}${topic ? `: ${topic}` : ""}`);
  await interaction.editReply(`Geplant${host.self ? "" : ` für ${host.who}`} am <t:${Math.floor(when / 1000)}:F> und in <#${LIVE_CHANNEL}> angekündigt${eventUrl ? `, mit Event: ${eventUrl}` : " (das Discord-Event ging nicht, die Ankündigung steht)"}. Zum Start: /live start${host.self ? "" : ` mit person`}.`);
}

/** Groß: Überschrift, Profilbild, was gerade läuft, unten das VoltFM-Banner. */
function liveCard(userId, topic, avatarUrl, song) {
  const lines = [
    "# 🔴 Jetzt live on air",
    `<@${userId}> moderiert gerade bei VoltFM.`,
    ...(topic ? [`> ${plain(topic)}`] : []),
    `-# seit <t:${Math.floor(Date.now() / 1000)}:t>`,
  ];
  return {
    flags: 1 << 15,
    // Gepingt wird nur die Live-Ping-Rolle, nie die Person oder @everyone.
    allowed_mentions: { parse: [], roles: LIVE_PING ? [LIVE_PING] : [] },
    components: [
      ...(LIVE_PING ? [{ type: 10, content: `<@&${LIVE_PING}>` }] : []),
      {
        type: 17, accent_color: 0xffd60a,
        components: [
          // Mit Profilbild als Vorschaubild rechts daneben; ohne Bild nur der Text.
          avatarUrl
            ? { type: 9, components: [{ type: 10, content: lines.join("\n") }], accessory: { type: 11, media: { url: avatarUrl } } }
            : { type: 10, content: lines.join("\n") },
          ...(song ? [
            { type: 14, divider: true, spacing: 1 },
            { type: 10, content: [
              "### 🎵 Läuft gerade",
              `**${md(song.title)}**${song.artist ? ` von ${md(song.artist)}` : ""}`,
              ...(Number.isFinite(song.listeners) ? [`-# 🎧 ${song.listeners} ${song.listeners === 1 ? "hört" : "hören"} zu`] : []),
            ].join("\n") },
          ] : []),
          { type: 12, items: [{ media: { url: ANNOUNCE_BANNER.url }, description: ANNOUNCE_BANNER.alt }] },
          { type: 1, components: [
            { type: 2, style: 5, label: "Jetzt reinhören", emoji: { name: "📻" }, url: `https://lautstation.de/?station=${STATION}` },
            { type: 2, style: 5, label: "voltfm.xyz", emoji: { name: "🎧" }, url: "https://voltfm.xyz/radio" },
          ] },
        ],
      },
    ],
  };
}

function mayGoLive(interaction) {
  if (interaction.memberPermissions?.has(PermissionFlagsBits.Administrator)) return true;
  const roles = interaction.member?.roles;
  const ids = Array.isArray(roles) ? roles : [...(roles?.cache?.keys() ?? [])];
  return ids.some((r) => LIVE_ROLES.includes(r));
}

/** Vorschläge fürs Thema: was getippt ist zuerst, dann die passenden aus der Liste. */
client.on(Events.InteractionCreate, async (interaction) => {
  if (!interaction.isAutocomplete() || interaction.commandName !== "live") return;
  try {
    const typed = String(interaction.options.getFocused() ?? "").trim().slice(0, 100);
    const matches = LIVE_TOPICS.filter((t) => t.toLowerCase().includes(typed.toLowerCase()));
    const list = [...(typed && !matches.some((t) => t.toLowerCase() === typed.toLowerCase()) ? [typed] : []), ...matches];
    await interaction.respond(list.slice(0, 25).map((t) => ({ name: t, value: t })));
  } catch (e) { log("[live] Vorschläge:", e.message); }
});

client.on(Events.InteractionCreate, async (interaction) => {
  if (!interaction.isChatInputCommand() || interaction.commandName !== "live") return;
  const reply = (content) => interaction.reply({ content, flags: MessageFlags.Ephemeral });
  try {
    if (interaction.guildId !== GUILD || !LIVE_CHANNEL) return await reply("Das geht nur auf dem VoltFM-Server.");
    if (!mayGoLive(interaction)) return await reply("/live können nur Moderatoren und die Senderleitung nutzen.");
    const sub = interaction.options.getSubcommand(false) ?? "start";
    if (sub === "ende") await liveEnd(interaction);
    else if (sub === "planen") await livePlan(interaction, reply);
    else await liveNow(interaction, reply);
  } catch (e) {
    log("[live] fehlgeschlagen:", e?.status ?? "", e.message);
    const text = "Das ging gerade nicht. Sag bitte der Senderleitung Bescheid.";
    try { interaction.deferred ? await interaction.editReply(text) : await reply(text); } catch {}
  }
});

/* ---------- /ankuendigung: Ankündigung als Karte, Text kommt aus einem Formular ---------- */
const ANNOUNCE_TITLE_MAX = 200;
const ANNOUNCE_TEXT_MAX = 3500;
/** Unter jeder Ankündigung ohne eigenes Banner, wie bei den News: das VoltFM-Banner (src/app/opengraph-image.png). */
const ANNOUNCE_BANNER = { url: "https://voltfm.xyz/opengraph-image.png", alt: "VoltFM: Dein Sound. Deine Community. Dein Radio." };

/** Eigenes Banner: erlaubte Bildarten mit Dateiendung, höchstens so groß wie ein Upload des Bots sein darf. */
const BANNER_TYPES = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp", "image/gif": "gif" };
const BANNER_MAX_BYTES = 10 * 1024 * 1024;
/** Hochgeladene Banner, bis das Formular abgeschickt ist (Schlüssel: ID des Befehls). In die customId passt die Adresse nicht. */
const pendingBanners = new Map();
const PENDING_BANNER_MS = 24 * 60 * 60_000;

const ANNOUNCE_COMMAND = {
  name: "ankuendigung",
  description: "Eine Ankündigung als Karte posten (Text kommt im nächsten Schritt)",
  options: [
    { type: 3, name: "ping", description: "Wer benachrichtigt wird", required: true,
      choices: [
        { name: "Niemand", value: "none" },
        ...Object.entries(ANNOUNCE_PINGS).slice(0, 23).map(([name, id]) => ({ name, value: String(id) })),
        { name: "@everyone", value: "everyone" },
      ] },
    { type: 7, name: "kanal", description: "Wohin (leer lassen = #ankündigungen)", required: false,
      channel_types: [ChannelType.GuildText, ChannelType.GuildAnnouncement] },
    { type: 11, name: "banner", description: "Eigenes Banner hochladen (leer lassen = VoltFM-Banner)", required: false },
  ],
};

function mayAnnounce(interaction) {
  if (interaction.memberPermissions?.has(PermissionFlagsBits.Administrator)) return true;
  const roles = interaction.member?.roles;
  const ids = Array.isArray(roles) ? roles : [...(roles?.cache?.keys() ?? [])];
  return ids.some((r) => ANNOUNCE_ROLES.includes(r));
}

/** Nur was in der Auswahl steht: niemand, @everyone oder eine der eingestellten Rollen. */
function announcePing(value) {
  if (value === "everyone") return { text: "@everyone", allowed: { parse: ["everyone"] } };
  if (Object.values(ANNOUNCE_PINGS).map(String).includes(value)) return { text: `<@&${value}>`, allowed: { parse: [], roles: [value] } };
  return { text: null, allowed: { parse: [] } };
}

/** Lädt das eigene Banner von Discord, damit es fest an der Ankündigung hängt: Die Adresse aus dem Befehl läuft ab. */
async function loadBanner(banner) {
  const r = await fetch(banner.url, { signal: AbortSignal.timeout(20_000) });
  if (!r.ok) throw new Error(`Banner nicht geladen (${r.status})`);
  return { name: `banner.${BANNER_TYPES[banner.type]}`, contentType: banner.type, data: Buffer.from(await r.arrayBuffer()) };
}

/** `file` ist das eigene Banner; ohne kommt das VoltFM-Banner darunter. */
function announcementCard(title, text, ping, file) {
  const banner = file ? { url: `attachment://${file.name}`, alt: `Banner zur Ankündigung: ${title}` } : ANNOUNCE_BANNER;
  return {
    flags: 1 << 15,
    allowed_mentions: ping.allowed,
    ...(file ? { attachments: [{ id: 0, filename: file.name }] } : {}),
    components: [
      ...(ping.text ? [{ type: 10, content: ping.text }] : []),
      { type: 17, accent_color: 0xffd60a, components: [
        { type: 10, content: `# ${title}\n${text}` },
        { type: 12, items: [{ media: { url: banner.url }, description: banner.alt }] },
      ] },
    ],
  };
}

async function handleAnnounceCommand(interaction) {
  const reply = (content) => interaction.reply({ content, flags: MessageFlags.Ephemeral });
  if (interaction.guildId !== GUILD) return reply("Das geht nur auf dem VoltFM-Server.");
  if (!mayAnnounce(interaction)) return reply("Ankündigungen posten kann nur die Leitung.");
  const channelId = interaction.options.getChannel("kanal")?.id ?? ANNOUNCE_CHANNEL;
  if (!channelId) return reply("Bitte wähl einen Kanal aus.");
  if (ANNOUNCE_BLOCKED.includes(channelId)) {
    return reply(`In <#${channelId}> kommen nur die Beiträge der Website, automatisch. Lass den Kanal leer, dann geht es nach <#${ANNOUNCE_CHANNEL}>.`);
  }
  const ping = interaction.options.getString("ping") ?? "none";
  const upload = interaction.options.getAttachment("banner");
  if (upload) {
    const type = (upload.contentType ?? "").split(";")[0].trim().toLowerCase();
    if (!Object.hasOwn(BANNER_TYPES, type)) return reply("Das Banner muss ein Bild sein: PNG, JPG, WebP oder GIF.");
    if (upload.size > BANNER_MAX_BYTES) return reply("Das Banner ist zu groß, höchstens 10 MB.");
    for (const [id, b] of pendingBanners) if (Date.now() - b.at > PENDING_BANNER_MS) pendingBanners.delete(id);
    pendingBanners.set(interaction.id, { url: upload.url, type, at: Date.now() });
  }
  const modal = new ModalBuilder()
    .setCustomId(`ankuendigung:${channelId}:${ping}${upload ? `:${interaction.id}` : ""}`)
    .setTitle("Ankündigung")
    .addComponents(
      new ActionRowBuilder().addComponents(new TextInputBuilder()
        .setCustomId("titel").setLabel("Überschrift").setStyle(TextInputStyle.Short)
        .setMaxLength(ANNOUNCE_TITLE_MAX).setRequired(true)),
      new ActionRowBuilder().addComponents(new TextInputBuilder()
        .setCustomId("text").setLabel("Text")
        .setPlaceholder("Markdown geht: **fett**, ## Zwischenüberschrift, > Zitat, Links")
        .setStyle(TextInputStyle.Paragraph).setMaxLength(ANNOUNCE_TEXT_MAX).setRequired(true)),
    );
  await interaction.showModal(modal);
}

async function handleAnnounceSubmit(interaction) {
  const [, channelId, pingValue, bannerId] = interaction.customId.split(":");
  await interaction.deferReply({ flags: MessageFlags.Ephemeral });
  if (interaction.guildId !== GUILD || !mayAnnounce(interaction)) {
    return interaction.editReply("Ankündigungen posten kann nur die Leitung.");
  }
  try {
    const channel = await client.channels.fetch(channelId);
    if (channel?.guildId !== GUILD || ANNOUNCE_BLOCKED.includes(channelId) || ![ChannelType.GuildText, ChannelType.GuildAnnouncement].includes(channel.type)) {
      return await interaction.editReply("In diesen Kanal kann ich keine Ankündigung posten.");
    }
    const title = interaction.fields.getTextInputValue("titel").trim();
    const text = interaction.fields.getTextInputValue("text").trim();
    const ping = announcePing(pingValue);
    let file = null;
    if (bannerId) {
      try {
        const banner = pendingBanners.get(bannerId);
        if (!banner) throw new Error("Banner nicht mehr vorgemerkt (Neustart?)");
        file = await loadBanner(banner);
      } catch (e) {
        // Lieber gar nicht posten als mit dem falschen Banner. Der getippte Text geht zurück, damit er nicht weg ist.
        log("[ankündigung] Banner fehlt:", e.message);
        return await interaction.editReply({
          content: "Dein Banner ließ sich nicht laden, deshalb ist nichts gepostet. Ruf /ankuendigung bitte noch mal auf und lade es neu hoch. Dein Text hängt hier an.",
          files: [{ attachment: Buffer.from(`${title}\n\n${text}\n`), name: "ankuendigung.txt" }],
        });
      }
    }
    const message = await client.rest.post(`/channels/${channelId}/messages`, { body: announcementCard(title, text, ping, file), ...(file ? { files: [file] } : {}) });
    if (bannerId) pendingBanners.delete(bannerId);
    log(`[ankündigung] ${interaction.user.tag} in #${channel.name}: ${title}${ping.text ? ` (Ping ${ping.text})` : ""}`);
    await interaction.editReply(`Gepostet: https://discord.com/channels/${GUILD}/${channelId}/${message.id}`);
  } catch (e) {
    log("[ankündigung] nicht gepostet:", e?.status ?? "", e.message);
    await interaction.editReply("Die Ankündigung ging nicht raus. Fehlen mir in dem Kanal Rechte?").catch(() => {});
  }
}

client.on(Events.InteractionCreate, async (interaction) => {
  try {
    if (interaction.isChatInputCommand() && interaction.commandName === "ankuendigung") await handleAnnounceCommand(interaction);
    else if (interaction.isModalSubmit() && interaction.customId.startsWith("ankuendigung:")) await handleAnnounceSubmit(interaction);
  } catch (e) { log("[ankündigung] Fehler:", e.message); }
});

/* ---------- Reaktionen unter News-Beiträgen ---------- */
/** Setzt die fehlenden Reaktionen, der Reihe nach (Discord nimmt Reaktionen nur einzeln an). */
async function react(channelId, messageId, already = []) {
  for (const emoji of REACT_EMOJIS) {
    if (already.includes(emoji)) continue;
    try { await client.rest.put(`/channels/${channelId}/messages/${messageId}/reactions/${encodeURIComponent(emoji)}/@me`); }
    catch (e) { log(`[reaktionen] ${emoji} unter ${messageId} nicht gesetzt:`, e.message); return; }
  }
}

client.on(Events.MessageCreate, (message) => {
  if (!REACT_EMOJIS.length || message.guildId !== GUILD || message.system || !REACT_CHANNELS.includes(message.channelId)) return;
  react(message.channelId, message.id);
});

/** Beim Start: die letzten Beiträge nachholen, die noch nicht alle Reaktionen haben. */
async function reactToRecent() {
  for (const channelId of REACT_CHANNELS) {
    try {
      const messages = await client.rest.get(`/channels/${channelId}/messages?limit=50`);
      let n = 0;
      for (const m of messages.reverse()) {
        if (m.type !== 0 && m.type !== 19) continue;
        const mine = (m.reactions ?? []).filter((r) => r.me).map((r) => (r.emoji.id ? `${r.emoji.name}:${r.emoji.id}` : r.emoji.name));
        if (REACT_EMOJIS.every((e) => mine.includes(e))) continue;
        await react(channelId, m.id, mine);
        n++;
      }
      if (n) log(`[reaktionen] ${n} Beitrag/Beiträge in ${channelId} nachgeholt`);
    } catch (e) { log(`[reaktionen] Kanal ${channelId} nicht lesbar:`, e.message); }
  }
}

client.once(Events.ClientReady, async (c) => {
  log(`VoltFM Zentrale online als ${c.user.tag}`);
  tick(); setInterval(tick, 30_000);
  if (ROLES.length || Object.keys(USER_ROLES).length) { sweep(); setInterval(sweep, 6 * 60 * 60 * 1000); }
  if (LIVE_CHANNEL) {
    // Legt /live an oder aktualisiert ihn; andere Befehle dieser App bleiben unberührt.
    try { await c.application.commands.create(LIVE_COMMAND, GUILD); log("[live] Befehl /live bereit"); }
    catch (e) { log("[live] Befehl nicht angelegt:", e.message); }
  }
  if (ANNOUNCE_ROLES.length || ANNOUNCE_CHANNEL) {
    try { await c.application.commands.create(ANNOUNCE_COMMAND, GUILD); log("[ankündigung] Befehl /ankuendigung bereit"); }
    catch (e) { log("[ankündigung] Befehl nicht angelegt:", e.message); }
  }
  if (REACT_CHANNELS.length && REACT_EMOJIS.length) reactToRecent();
  if (NOW_CHANNEL) { await adoptNowMessage(); updateNowPlaying(); setInterval(updateNowPlaying, 15_000); }
});

process.on("SIGTERM", () => { client.destroy(); process.exit(0); });
process.on("unhandledRejection", (e) => log("unbehandelt:", e?.message ?? e));
await client.login(TOKEN);
