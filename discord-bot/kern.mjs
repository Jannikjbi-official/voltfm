// Gemeinsamer Kern: Einstellungen, Discord-Client, Speicher (eine JSON-Datei) und kleine Helfer.
import { readFileSync, renameSync, writeFileSync } from "node:fs";
import { Client, GatewayIntentBits as Intent, MessageFlags, Partials, PermissionFlagsBits as P } from "discord.js";

export const env = (k, d = "") => (process.env[k] ?? d).trim().replace(/^['"]|['"]$/g, "");
export const list = (k) => env(k).split(",").map((v) => v.trim()).filter(Boolean);
export const log = (...a) => console.log(new Date().toISOString(), ...a);
export const TOKEN = env("DISCORD_BOT_TOKEN");
export const GUILD = env("GUILD_ID");
/** Die Leitung: darf ankündigen, über Vorschläge entscheiden und Gewinnspiele starten. */
export const LEITUNG = list("ANNOUNCE_ROLE_IDS");

if (!TOKEN) { console.warn("DISCORD_BOT_TOKEN fehlt – warte."); setInterval(() => {}, 2 ** 30); await new Promise(() => {}); }

/** Ist der „Message Content Intent“ im Developer Portal aus, würde Discord die ganze Anmeldung ablehnen. Deshalb vorher fragen. */
async function mayReadContent() {
  const r = await fetch("https://discord.com/api/v10/applications/@me", {
    headers: { Authorization: `Bot ${TOKEN}` }, signal: AbortSignal.timeout(10_000),
  });
  if (!r.ok) throw new Error(`Discord antwortet ${r.status} auf die Frage nach den Intents`);
  return Boolean((await r.json()).flags & ((1 << 18) | (1 << 19)));
}
export const LIEST_TEXT = await mayReadContent();
if (!LIEST_TEXT) log("Message Content Intent ist aus: Kanalregeln, Zählspiel und Spiele ruhen.");

export const client = new Client({
  intents: [
    Intent.Guilds, Intent.GuildMembers, Intent.GuildMessages, Intent.GuildMessageReactions,
    Intent.GuildModeration, Intent.GuildVoiceStates, ...(LIEST_TEXT ? [Intent.MessageContent] : []),
  ],
  partials: [Partials.Message, Partials.Reaction],
});

/* ---------- Speicher ---------- */
const FILE = env("DATA_FILE", "/data/zentrale.json");
let saved = {};
// Nur eine fehlende Datei heißt „leer“. Eine kaputte bricht den Start ab, statt überschrieben zu werden.
try { saved = JSON.parse(readFileSync(FILE, "utf8")); } catch (e) { if (e.code !== "ENOENT") throw e; }
export const data = {
  kanal: {}, regeln: {}, autorollen: [], levelrollen: {}, xp: {}, warnungen: {}, statistik: {}, temp: [],
  sterne: {}, sternzahl: 3, ticket: {}, auto: [], youtube: [], twitch: [], befehle: {}, gewinnspiele: {},
  zaehlen: { zahl: 0 }, automod: {}, ...saved,
};
let timer = null;
export function flush() {
  clearTimeout(timer); timer = null;
  writeFileSync(`${FILE}.neu`, JSON.stringify(data));
  renameSync(`${FILE}.neu`, FILE);
}
export function save() {
  timer ??= setTimeout(() => { try { flush(); } catch (e) { log("[speicher] nicht geschrieben:", e.message); } }, 2000);
}

/* ---------- Helfer ---------- */
export const md = (t) => String(t ?? "").replace(/([\\*_`~|>#\[\]()-])/g, "\\$1");
/** Wie md, und dazu keine Erwähnungen aus fremdem Text. */
export const plain = (t) => md(t).replace(/[<@:]/g, "\\$&");
export const guild = () => client.guilds.cache.get(GUILD);
export const post = (channelId, body, files) => client.rest.post(`/channels/${channelId}/messages`, { body, files });
export const leise = (i, content) => i.reply({ content, flags: MessageFlags.Ephemeral, allowedMentions: { parse: [] } });
export const button = (custom_id, label, emoji, style = 2) => ({ type: 2, style, label, custom_id, emoji: { name: emoji } });
export const input = (custom_id, label, max_length, style = 1) => ({ type: 1, components: [{ type: 4, custom_id, label, style, max_length, required: true }] });

/** Eine Karte im VoltFM-Look. `ping` ist eine Rollen- oder Personen-Erwähnung, die als einzige benachrichtigt. */
export function karte(text, { ping, bild, thumb, buttons, farbe = 0xffd60a } = {}) {
  const [, rolle, id] = ping?.match(/^<@(&?)(\d+)>$/) ?? [];
  return {
    flags: MessageFlags.IsComponentsV2,
    allowed_mentions: id ? { [rolle ? "roles" : "users"]: [id] } : { parse: [] },
    components: [
      ...(ping ? [{ type: 10, content: ping }] : []),
      { type: 17, accent_color: farbe, components: [
        thumb
          ? { type: 9, components: [{ type: 10, content: text }], accessory: { type: 11, media: { url: thumb } } }
          : { type: 10, content: text },
        ...(bild ? [{ type: 12, items: [{ media: { url: bild } }] }] : []),
        ...(buttons ? [{ type: 1, components: buttons }] : []),
      ] },
    ],
  };
}

export function hatRolle(interaction, ids) {
  if (interaction.memberPermissions?.has(P.Administrator)) return true;
  const roles = interaction.member?.roles;
  return (Array.isArray(roles) ? roles : [...(roles?.cache?.keys() ?? [])]).some((r) => ids.includes(r));
}

/** Eintrag im Log-Kanal, falls einer eingerichtet ist. */
export async function protokoll(text, farbe = 0x5c5f66) {
  if (!data.kanal.log) return;
  try { await post(data.kanal.log, karte(text.slice(0, 3900), { farbe })); }
  catch (e) { log("[log] nicht gepostet:", e.message); }
}
