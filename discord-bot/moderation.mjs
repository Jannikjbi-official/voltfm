// Moderation: /mod, Log-Kanal, Honeypot, Kanalregeln (nur Medien, nur Befehle, keine Anhänge, automatisch löschen).
import { Events, PermissionFlagsBits as P, SnowflakeUtil } from "discord.js";
import { GUILD, LIEST_TEXT, client, data, leise, guild, log, plain, protokoll, save } from "./kern.mjs";

const ROT = 0xe5484d;
const JAHR = 365 * 86_400_000;
const PERSON = { type: 6, name: "person", description: "Wen betrifft es?", required: true };
const GRUND = { type: 3, name: "grund", description: "Warum? Steht im Log", max_length: 300 };
const RECHT = {
  bann: P.BanMembers, entbannen: P.BanMembers, kick: P.KickMembers, timeout: P.ModerateMembers, verwarnen: P.ModerateMembers,
  verwarnungen: P.ModerateMembers, verzeihen: P.ModerateMembers, aufraeumen: P.ManageMessages, langsam: P.ManageChannels,
};

const warnungen = (id) => (data.warnungen[id] ?? []).filter((w) => w.zeit > Date.now() - JAHR);

async function mod(i) {
  const sub = i.options.getSubcommand();
  if (!i.memberPermissions.has(RECHT[sub])) return leise(i, "Dafür fehlt dir das Recht auf diesem Server.");
  const grund = i.options.getString("grund") ?? "kein Grund angegeben";
  const user = i.options.getUser("person");
  const member = i.options.getMember("person");
  const wer = `<@${user?.id}> (${plain(user?.username)})`;
  const reason = `${i.user.username}: ${grund}`;

  if (["bann", "kick", "timeout", "verwarnen"].includes(sub)) {
    if (!member && sub !== "bann") return leise(i, "Die Person ist nicht auf dem Server.");
    if (member && (member.id === i.user.id || member.id === i.guild.ownerId || member.user.bot && sub === "verwarnen" ||
      i.user.id !== i.guild.ownerId && member.roles.highest.comparePositionTo(i.member.roles.highest) >= 0)) {
      return leise(i, "Das geht nur bei Personen, deren Rolle unter deiner steht.");
    }
    if (member && !{ bann: member.bannable, kick: member.kickable, timeout: member.moderatable, verwarnen: true }[sub]) {
      return leise(i, "Da komme ich nicht ran. Meine Rolle muss über der Rolle der Person stehen, und ich brauche das passende Recht.");
    }
  }
  await i.deferReply({ flags: 64 });
  const fertig = (text) => i.editReply({ content: text, allowedMentions: { parse: [] } });
  switch (sub) {
    case "bann": // Bann und Entbannung stehen über das Ereignis im Log, auch wenn sie von Hand passieren.
      await i.guild.members.ban(user.id, { reason, deleteMessageSeconds: (i.options.getInteger("loeschen") ?? 0) * 3600 });
      return fertig(`${wer} ist gebannt.`);
    case "entbannen": {
      const id = i.options.getString("id").trim();
      if (!/^\d{17,20}$/.test(id)) return fertig("Das ist keine Discord-ID.");
      try { await i.guild.members.unban(id, reason); }
      catch (e) { if (e.code !== 10026) throw e; return fertig("Diese ID ist nicht gebannt."); }
      return fertig(`<@${id}> ist entbannt.`);
    }
    case "kick":
      await member.kick(reason);
      protokoll(`### 👢 Kick\n${wer}, von <@${i.user.id}>\n> ${plain(grund)}`, ROT);
      return fertig(`${wer} ist gekickt.`);
    case "timeout": {
      const minuten = i.options.getInteger("minuten");
      await member.timeout(minuten ? minuten * 60_000 : null, reason);
      protokoll(`### 🔇 Timeout ${minuten ? `für ${minuten} Minuten` : "aufgehoben"}\n${wer}, von <@${i.user.id}>\n> ${plain(grund)}`, ROT);
      return fertig(minuten ? `${wer} hat ${minuten} Minuten Pause.` : `Der Timeout von ${wer} ist aufgehoben.`);
    }
    case "verwarnen": {
      const alle = data.warnungen[user.id] = [...warnungen(user.id), { zeit: Date.now(), von: i.user.id, grund }];
      save();
      protokoll(`### ⚠️ Verwarnung ${alle.length}\n${wer}, von <@${i.user.id}>\n> ${plain(grund)}`, ROT);
      const dm = await user.send({ content: `Du hast auf dem VoltFM-Discord eine Verwarnung bekommen: ${plain(grund)}`, allowedMentions: { parse: [] } }).catch(() => null);
      return fertig(`${wer} ist verwarnt (Nummer ${alle.length})${dm ? "" : ". Die Direktnachricht kam nicht an, DMs sind zu"}.`);
    }
    case "verwarnungen": {
      const alle = warnungen(user.id);
      const zeilen = alle.map((w, n) => `${n + 1}. <t:${Math.floor(w.zeit / 1000)}:d> von <@${w.von}>: ${plain(w.grund)}`);
      return fertig(alle.length ? `${wer}:\n${zeilen.slice(-15).join("\n")}`.slice(0, 2000) : `${wer} hat keine Verwarnungen.`);
    }
    case "verzeihen":
      delete data.warnungen[user.id]; save();
      protokoll(`### 🕊️ Verwarnungen gelöscht\n${wer}, von <@${i.user.id}>`);
      return fertig(`Die Verwarnungen von ${wer} sind weg.`);
    case "aufraeumen": {
      const weg = await i.channel.bulkDelete(i.options.getInteger("anzahl"), true);
      protokoll(`### 🧹 Aufgeräumt\n${weg.size} Nachrichten in <#${i.channelId}>, von <@${i.user.id}>`);
      return fertig(`${weg.size} Nachrichten gelöscht. Was älter als 14 Tage ist, lässt Discord hier nicht zu.`);
    }
    case "langsam": {
      const sekunden = i.options.getInteger("sekunden");
      await i.channel.setRateLimitPerUser(sekunden, reason);
      return fertig(sekunden ? `Slowmode: ${sekunden} Sekunden.` : "Slowmode ist aus.");
    }
  }
}

export const befehle = [{
  run: mod,
  name: "mod", description: "Moderation", default_member_permissions: String(P.ModerateMembers),
  options: [
    { type: 1, name: "verwarnen", description: "Verwarnung aussprechen, die Person bekommt eine DM", options: [PERSON, { ...GRUND, required: true }] },
    { type: 1, name: "verwarnungen", description: "Verwarnungen der letzten 12 Monate ansehen", options: [PERSON] },
    { type: 1, name: "verzeihen", description: "Alle Verwarnungen einer Person löschen", options: [PERSON] },
    { type: 1, name: "timeout", description: "Stummschalten (0 Minuten hebt es auf)", options: [
      PERSON, { type: 4, name: "minuten", description: "Wie lange, höchstens 28 Tage", required: true, min_value: 0, max_value: 40_320 }, GRUND] },
    { type: 1, name: "kick", description: "Vom Server werfen", options: [PERSON, GRUND] },
    { type: 1, name: "bann", description: "Bannen, geht auch mit der ID", options: [
      PERSON, GRUND, { type: 4, name: "loeschen", description: "Nachrichten der letzten X Stunden mitlöschen", min_value: 0, max_value: 168 }] },
    { type: 1, name: "entbannen", description: "Bann aufheben", options: [{ type: 3, name: "id", description: "Discord-ID der Person", required: true, max_length: 20 }, GRUND] },
    { type: 1, name: "aufraeumen", description: "Die letzten Nachrichten in diesem Kanal löschen", options: [
      { type: 4, name: "anzahl", description: "Wie viele", required: true, min_value: 1, max_value: 100 }] },
    { type: 1, name: "langsam", description: "Slowmode in diesem Kanal (0 = aus)", options: [
      { type: 4, name: "sekunden", description: "Abstand zwischen zwei Nachrichten", required: true, min_value: 0, max_value: 21_600 }] },
  ],
}];

/* ---------- Log ---------- */
client.on(Events.GuildMemberAdd, (m) => m.guild.id === GUILD &&
  protokoll(`### 📥 Beigetreten\n<@${m.id}> (${plain(m.user.username)}), Konto von <t:${Math.floor(m.user.createdTimestamp / 1000)}:R>`));
client.on(Events.GuildMemberRemove, (m) => {
  if (m.guild.id !== GUILD) return;
  if (data.xp[m.id]) { delete data.xp[m.id]; save(); }
  protokoll(`### 📤 Weg\n<@${m.id}> (${plain(m.user.username)})`);
});
client.on(Events.GuildBanAdd, async (ban) => {
  if (ban.guild.id !== GUILD) return;
  const { reason } = await ban.fetch().catch(() => ban);
  protokoll(`### 🔨 Gebannt\n<@${ban.user.id}> (${plain(ban.user.username)})\n> ${plain(reason ?? "kein Grund angegeben")}`, ROT);
});
client.on(Events.GuildBanRemove, (ban) => ban.guild.id === GUILD &&
  protokoll(`### 🔓 Entbannt\n<@${ban.user.id}> (${plain(ban.user.username)})`));
client.on(Events.MessageDelete, (m) => {
  // Gelöschtes aus Regel- und Honeypot-Kanälen gehört nicht ins Log, ebenso wenig, was der Bot nie gesehen hat.
  if (m.guildId !== GUILD || !m.author || m.author.bot || data.regeln[m.channelId] || m.channelId === data.kanal.honeypot) return;
  const text = m.content ? `\n> ${plain(m.content).slice(0, 1500).replace(/\n/g, "\n> ")}` : "";
  protokoll(`### 🗑️ Nachricht gelöscht\nvon <@${m.author.id}> in <#${m.channelId}>${text}${m.attachments.size ? `\n-# ${m.attachments.size} Anhang/Anhänge` : ""}`);
});
client.on(Events.MessageUpdate, (alt, neu) => {
  if (neu.guildId !== GUILD || !neu.author || neu.author.bot || alt.partial || alt.content === neu.content) return;
  protokoll(`### ✏️ Nachricht bearbeitet\nvon <@${neu.author.id}>: ${neu.url}\n**Vorher:** ${plain(alt.content).slice(0, 1500)}\n**Jetzt:** ${plain(neu.content).slice(0, 1500)}`);
});

/* ---------- Honeypot und Kanalregeln ---------- */
const ERLAUBT = {
  medien: (m) => m.attachments.size || m.stickers.size || /https?:\/\//.test(m.content),
  befehle: () => false,
  ohneanhang: (m) => !m.attachments.size,
  loeschen: () => true,
};

/** true, wenn die Nachricht weg ist und sonst nichts mehr mit ihr passieren soll. Das Team (Nachrichten verwalten) ist ausgenommen. */
export async function pruefen(m) {
  const honeypot = m.channelId === data.kanal.honeypot;
  const regel = data.regeln[m.channelId];
  if (!honeypot && !regel || m.member?.permissions.has(P.ManageMessages)) return false;
  if (honeypot) {
    try { // Bann und sofort wieder auf: wirft raus und löscht die Nachrichten der letzten Stunde auf dem ganzen Server.
      await m.guild.members.ban(m.author.id, { reason: "Honeypot-Kanal", deleteMessageSeconds: 3600 });
      await m.guild.members.unban(m.author.id, "Honeypot-Kanal: nur rausgeworfen");
    } catch (e) { log("[honeypot]", e.message); await m.delete().catch(() => {}); }
    return true;
  }
  if (!LIEST_TEXT || ERLAUBT[regel.art](m)) return false;
  await m.delete().catch((e) => log("[regel] nicht gelöscht:", e.message));
  return true;
}

/** Löscht in Auto-Delete-Kanälen, was alt genug ist. `ab` wandert mit, Angepinntes bleibt. */
export async function autoLoeschen() {
  for (const [id, regel] of Object.entries(data.regeln)) {
    if (regel.art !== "loeschen") continue;
    const channel = guild()?.channels.cache.get(id);
    if (!channel) continue;
    try {
      const grenze = Date.now() - regel.minuten * 60_000;
      const alt = [...(await channel.messages.fetch({ after: regel.ab, limit: 100, cache: false })).values()]
        .filter((m) => m.createdTimestamp < grenze);
      if (!alt.length) continue;
      const weg = alt.filter((m) => !m.pinned);
      if (weg.length) await channel.bulkDelete(weg, true);
      regel.ab = alt.map((m) => m.id).reduce((a, b) => (BigInt(a) > BigInt(b) ? a : b));
      save();
    } catch (e) { log(`[auto-löschen] ${id}:`, e.message); }
  }
}
export const jetztId = () => String(SnowflakeUtil.generate());
