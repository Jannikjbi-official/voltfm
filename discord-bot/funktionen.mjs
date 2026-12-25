// Verbindet die Funktionen mit Discord: Befehle, Knöpfe, Nachrichten und was regelmäßig läuft.
import { Events } from "discord.js";
import { autoNachrichten, twitch, youtube } from "./alarme.mjs";
import * as community from "./community.mjs";
import * as einrichten from "./einrichten.mjs";
import { GUILD, client, data, leise, guild, log, save } from "./kern.mjs";
import * as moderation from "./moderation.mjs";
import * as spiele from "./spiele.mjs";

const befehle = new Map([community, einrichten, moderation, spiele].flatMap((m) => m.befehle).map((b) => [b.name, b]));

async function behandeln(i) {
  if (i.guildId !== GUILD) return;
  if (i.isAutocomplete()) {
    const alle = befehle.get(i.commandName)?.vorschlaege?.(i);
    const getippt = String(i.options.getFocused()).toLowerCase();
    return alle && i.respond(alle.filter((a) => a.name.toLowerCase().includes(getippt)).slice(0, 25));
  }
  if (i.isChatInputCommand()) {
    if (befehle.has(i.commandName)) return befehle.get(i.commandName).run(i);
    const eigener = Object.hasOwn(data.befehle, i.commandName) && data.befehle[i.commandName];
    return eigener && i.reply({ content: eigener.text, allowedMentions: { parse: [] } });
  }
  if (!i.isButton() && !i.isModalSubmit()) return;
  const [name, wert] = i.customId.split(":");
  return Object.hasOwn(community.aktionen, name) && community.aktionen[name](i, wert);
}
client.on(Events.InteractionCreate, async (i) => {
  try { await behandeln(i); } catch (e) {
    log(`[${i.commandName ?? i.customId}] fehlgeschlagen:`, e?.status ?? "", e.message);
    if (i.isAutocomplete()) return;
    const text = e.code === 50013 ? "Dafür fehlen mir auf dem Server Rechte." : "Das ging gerade nicht. Sag bitte der Senderleitung Bescheid.";
    await (i.deferred ? i.editReply(text) : leise(i, text)).catch(() => {});
  }
});

client.on(Events.MessageCreate, async (m) => {
  if (m.guildId !== GUILD || m.author.bot || m.webhookId || m.system) return;
  try {
    if (await moderation.pruefen(m)) return;
    spiele.zaehlen(m);
    await community.xpGeben(m, spiele.geraten(m) ? spiele.SPIEL_XP : 0);
  } catch (e) { log("[nachricht]", e.message); }
});

/** Läuft sofort und dann regelmäßig, aber nie zweimal gleichzeitig. */
function alle(minuten, fn) {
  let laeuft = false;
  const lauf = async () => {
    if (laeuft) return;
    laeuft = true;
    try { await fn(); } catch (e) { log(`[${fn.name}]`, e.message); } finally { laeuft = false; }
  };
  lauf(); setInterval(lauf, minuten * 60_000);
}

export async function starten(hoerer) {
  for (const { run, vorschlaege, ...befehl } of befehle.values()) {
    try { await guild().commands.create(befehl); } catch (e) { log(`[/${befehl.name}] nicht angelegt:`, e.message); }
  }
  log(`${befehle.size} Befehle bereit`);
  community.aufraeumen();
  alle(1, moderation.autoLoeschen);
  alle(0.5, community.gewinnspielePruefen);
  alle(1, autoNachrichten);
  alle(2, twitch);
  alle(10, youtube);
  alle(10, () => community.statistik(hoerer));
}

/** Wer nicht mehr da ist, verliert seine XP, auch wenn der Bot beim Verlassen aus war. Verwarnungen verfallen nach 12 Monaten. */
export function vergessen(mitglieder) {
  for (const id of Object.keys(data.xp)) if (!mitglieder.has(id)) delete data.xp[id];
  const grenze = Date.now() - 365 * 86_400_000;
  for (const [id, w] of Object.entries(data.warnungen)) {
    data.warnungen[id] = w.filter((x) => x.zeit > grenze);
    if (!data.warnungen[id].length) delete data.warnungen[id];
  }
  save();
}
