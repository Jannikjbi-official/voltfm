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

/* ---------- /live: „Ich bin jetzt on air“ in den On-Air-Kanal ---------- */
const LIVE_COOLDOWN_MS = 30 * 60 * 1000;
const lastLive = new Map();
/** Wie md, und dazu keine Erwähnungen aus dem Text der Moderatoren. */
const plain = (t) => md(t).replace(/[<@:]/g, "\\$&");

const LIVE_COMMAND = {
  name: "live",
  description: "Ankündigen, dass du jetzt bei VoltFM on air bist",
  options: [{ type: 3, name: "thema", description: "Worum geht es in deiner Sendung? (optional)", required: false, max_length: 150 }],
};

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

client.on(Events.InteractionCreate, async (interaction) => {
  if (!interaction.isChatInputCommand() || interaction.commandName !== "live") return;
  const reply = (content) => interaction.reply({ content, flags: MessageFlags.Ephemeral });
  try {
    if (interaction.guildId !== GUILD || !LIVE_CHANNEL) return await reply("Das geht nur auf dem VoltFM-Server.");
    if (!mayGoLive(interaction)) return await reply("Live eintragen können nur Moderatoren und die Senderleitung.");
    const since = Date.now() - (lastLive.get(interaction.user.id) ?? 0);
    if (since < LIVE_COOLDOWN_MS) {
      return await reply(`Du hast dich gerade schon eingetragen. Wieder möglich in ${Math.ceil((LIVE_COOLDOWN_MS - since) / 60000)} Minuten.`);
    }
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const topic = interaction.options.getString("thema")?.trim() || null;
    // Server-Profilbild, falls gesetzt, sonst das normale Discord-Profilbild.
    const avatar = (interaction.member?.displayAvatarURL?.() ? interaction.member : interaction.user)
      .displayAvatarURL({ extension: "png", size: 512 });
    const song = await nowPlaying().catch(() => null);
    await client.rest.post(`/channels/${LIVE_CHANNEL}/messages`, { body: liveCard(interaction.user.id, topic, avatar, song) });
    lastLive.set(interaction.user.id, Date.now());
    log(`[live] ${interaction.user.tag} ist on air${topic ? `: ${topic}` : ""}`);
    await interaction.editReply(`Angekündigt in <#${LIVE_CHANNEL}>. Viel Spaß in der Sendung.`);
  } catch (e) {
    log("[live] Ankündigung fehlgeschlagen:", e?.status ?? "", e.message);
    const text = "Die Ankündigung ging gerade nicht raus. Sag bitte der Senderleitung Bescheid.";
    try { interaction.deferred ? await interaction.editReply(text) : await reply(text); } catch {}
  }
});

/* ---------- /ankuendigung: Ankündigung als Karte, Text kommt aus einem Formular ---------- */
const ANNOUNCE_TITLE_MAX = 200;
const ANNOUNCE_TEXT_MAX = 3500;
/** Unter jeder Ankündigung, wie bei den News: das VoltFM-Banner (src/app/opengraph-image.png). */
const ANNOUNCE_BANNER = { url: "https://voltfm.xyz/opengraph-image.png", alt: "VoltFM: Dein Sound. Deine Community. Dein Radio." };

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

function announcementCard(title, text, ping) {
  return {
    flags: 1 << 15,
    allowed_mentions: ping.allowed,
    components: [
      ...(ping.text ? [{ type: 10, content: ping.text }] : []),
      { type: 17, accent_color: 0xffd60a, components: [
        { type: 10, content: `# ${title}\n${text}` },
        { type: 12, items: [{ media: { url: ANNOUNCE_BANNER.url }, description: ANNOUNCE_BANNER.alt }] },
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
  const modal = new ModalBuilder()
    .setCustomId(`ankuendigung:${channelId}:${ping}`)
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
  const [, channelId, pingValue] = interaction.customId.split(":");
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
    const message = await client.rest.post(`/channels/${channelId}/messages`, { body: announcementCard(title, text, ping) });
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
