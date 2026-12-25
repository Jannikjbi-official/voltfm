// Community: Willkommen, Level, Vorschläge, Tickets, Starboard, eigene Sprachkanäle, Statistik-Kanäle,
// Gewinnspiele, eigene Befehle und Changelog.
import { randomInt } from "node:crypto";
import { ChannelType, Events, PermissionFlagsBits as P } from "discord.js";
import { GUILD, LEITUNG, button, client, data, leise, guild, hatRolle, input, karte, log, plain, post, save } from "./kern.mjs";

const bild = (u) => u.displayAvatarURL({ extension: "png", size: 256 });
const text = (i, id) => i.fields.getTextInputValue(id).trim();
const link = (kanal, id) => `https://discord.com/channels/${GUILD}/${kanal}/${id}`;

/* ---------- Willkommen ---------- */
export const WILLKOMMEN = "Schön, dass du da bist, {name}! Du bist Mitglied Nummer {anzahl}. 📻 Das Radio läuft rund um die Uhr auf voltfm.xyz.";
client.on(Events.GuildMemberAdd, (m) => {
  if (m.guild.id !== GUILD || m.user.bot || !data.kanal.willkommen) return;
  const t = (data.willkommen ?? WILLKOMMEN).replaceAll("{name}", `<@${m.id}>`).replaceAll("{anzahl}", m.guild.memberCount);
  post(data.kanal.willkommen, karte(`# 👋 Willkommen bei VoltFM\n${t}`, { ping: `<@${m.id}>`, thumb: bild(m) }))
    .catch((e) => log("[willkommen]", e.message));
});

/* ---------- Level ---------- */
/** Von Level l zum nächsten braucht es 5l² + 50l + 100 XP. */
export function stand(xp) {
  let level = 0, bis = 100;
  while (xp >= bis) { xp -= bis; level++; bis = 5 * level * level + 50 * level + 100; }
  return { level, xp, bis };
}
const zuletzt = new Map();
/** Fürs Schreiben gibt es höchstens einmal pro Minute 15 bis 25 XP, `extra` (Spiele) zählt immer. */
export async function xpGeben(m, extra = 0) {
  if (!data.kanal.level) return;
  const id = m.author.id;
  const frisch = Date.now() - (zuletzt.get(id) ?? 0) > 60_000;
  if (!frisch && !extra) return;
  if (frisch) zuletzt.set(id, Date.now());
  const alt = data.xp[id] ?? 0;
  data.xp[id] = alt + extra + (frisch ? randomInt(15, 26) : 0);
  save();
  const { level } = stand(data.xp[id]);
  if (level === stand(alt).level) return;
  try {
    const rollen = Object.entries(data.levelrollen).filter(([l, r]) => l <= level && !m.member.roles.cache.has(r)).map(([, r]) => r);
    if (rollen.length) await m.member.roles.add(rollen, `Level ${level}`);
  } catch (e) { log("[level] Rolle nicht vergeben:", e.message); }
  await post(data.kanal.level, karte(`### ⚡ Level ${level}\n<@${id}> ist aufgestiegen.`));
}
async function rang(i) {
  const user = i.options.getUser("person") ?? i.user;
  const xp = data.xp[user.id] ?? 0;
  const s = stand(xp);
  const voll = Math.floor((s.xp / s.bis) * 12);
  const platz = Object.values(data.xp).filter((x) => x > xp).length + 1;
  await i.reply({ content: `**${plain(user.displayName)}** ist auf Level **${s.level}**, Platz ${platz}\n\`${"▰".repeat(voll)}${"▱".repeat(12 - voll)}\` ${s.xp} / ${s.bis} XP`, allowedMentions: { parse: [] } });
}
async function bestenliste(i) {
  const top = Object.entries(data.xp).sort((a, b) => b[1] - a[1]).slice(0, 10);
  await i.reply({ content: top.length ? `## 🏆 Bestenliste\n${top.map(([id, xp], n) => `${n + 1}. <@${id}> Level ${stand(xp).level} (${xp} XP)`).join("\n")}` : "Noch hat niemand XP.", allowedMentions: { parse: [] } });
}

/* ---------- Vorschläge ---------- */
const VORSCHLAG = { ja: ["✅ Angenommen", 0x30a46c], nein: ["❌ Abgelehnt", 0xe5484d] };
async function vorschlag(i) {
  if (!data.kanal.vorschlaege) return leise(i, "Vorschläge sind noch nicht eingerichtet.");
  await i.showModal({ custom_id: "vorschlag", title: "Dein Vorschlag", components: [input("text", "Was sollen wir ändern oder neu machen?", 1500, 2)] });
}
async function vorschlagPosten(i) {
  await i.deferReply({ flags: 64 });
  const m = await post(data.kanal.vorschlaege, karte(`### 💡 Vorschlag von <@${i.user.id}>\n${plain(text(i, "text"))}`, {
    thumb: bild(i.user), buttons: [button("entscheiden:ja", "Annehmen", "✅"), button("entscheiden:nein", "Ablehnen", "❌")],
  }));
  await i.editReply(`Danke, dein Vorschlag steht hier: ${link(data.kanal.vorschlaege, m.id)}`);
  for (const e of ["👍", "👎"]) await client.rest.put(`/channels/${m.channel_id}/messages/${m.id}/reactions/${encodeURIComponent(e)}/@me`);
}
async function entscheiden(i, wie) {
  if (!hatRolle(i, LEITUNG)) return leise(i, "Darüber entscheidet die Leitung.");
  const [wort, farbe] = VORSCHLAG[wie];
  const [box] = i.message.components.map((c) => c.toJSON());
  box.accent_color = farbe;
  box.components = [...box.components.filter((c) => c.type !== 1), { type: 10, content: `**${wort}** von <@${i.user.id}>` }];
  await i.deferUpdate();
  await client.rest.patch(`/channels/${i.channelId}/messages/${i.message.id}`, { body: { components: [box], allowed_mentions: { parse: [] } } });
}

/* ---------- Tickets ---------- */
const TICKET = "ticket:";
const imTeam = (i) => hatRolle(i, [data.ticket.team]);
const oeffnend = new Set();
async function ticketFormular(i) {
  await i.showModal({ custom_id: "ticket", title: "Ticket öffnen", components: [input("text", "Worum geht es?", 1000, 2)] });
}
async function ticketOeffnen(i) {
  const g = i.guild;
  const da = g.channels.cache.find((c) => c.topic === TICKET + i.user.id);
  if (da) return leise(i, `Du hast schon ein offenes Ticket: <#${da.id}>`);
  if (oeffnend.has(i.user.id)) return leise(i, "Dein Ticket wird gerade angelegt.");
  oeffnend.add(i.user.id);
  try {
    await i.deferReply({ flags: 64 });
    data.ticket.nr = (data.ticket.nr ?? 0) + 1; save();
    const lesen = [P.ViewChannel, P.SendMessages, P.ReadMessageHistory, P.AttachFiles];
    const c = await g.channels.create({
      name: `ticket-${String(data.ticket.nr).padStart(4, "0")}`, topic: TICKET + i.user.id, parent: data.ticket.kategorie,
      permissionOverwrites: [
        { id: g.id, deny: [P.ViewChannel] },
        ...[i.user.id, data.ticket.team, client.user.id].map((id) => ({ id, allow: lesen })),
      ],
    });
    await post(c.id, karte(`## 🎫 Ticket von <@${i.user.id}>\n${plain(text(i, "text"))}\n-# Das Team meldet sich hier bei dir.`,
      { ping: `<@&${data.ticket.team}>`, buttons: [button("ticketzu", "Ticket schließen", "🔒", 4)] }));
    await i.editReply(`Dein Ticket: <#${c.id}>`);
  } finally { oeffnend.delete(i.user.id); }
}
async function ticketSchliessen(i) {
  const c = i.channel;
  if (!c.topic?.startsWith(TICKET)) return leise(i, "Das ist kein Ticket.");
  const von = c.topic.slice(TICKET.length);
  if (i.user.id !== von && !imTeam(i)) return leise(i, "Schließen kann das Ticket nur das Team oder wer es geöffnet hat.");
  await i.deferReply();
  if (data.kanal.ticketlog) { // Klappt das Protokoll nicht, bleibt das Ticket stehen.
    const alle = [];
    for (let before, seite; !seite || seite.size === 100; before = seite.lastKey()) {
      seite = await c.messages.fetch({ limit: 100, before, cache: false });
      alle.push(...seite.values());
    }
    const zeilen = alle.reverse().filter((m) => m.content || m.attachments.size)
      .map((m) => `[${m.createdAt.toISOString().slice(0, 16).replace("T", " ")} UTC] ${m.author.username}: ${m.content}${m.attachments.map((a) => ` [Anhang: ${a.name}]`).join("")}`);
    await post(data.kanal.ticketlog,
      { content: `🎫 **${c.name}** von <@${von}>, geschlossen von <@${i.user.id}>`, allowed_mentions: { parse: [] } },
      [{ name: `${c.name}.txt`, data: Buffer.from(zeilen.join("\n") || "Keine Textnachrichten.") }]);
  }
  await c.delete(`Ticket geschlossen von ${i.user.username}`);
}
export const ticketPanel = (kanal) => post(kanal, karte("## 🎫 Brauchst du Hilfe?\nMach ein Ticket auf. Nur du und das Team können es lesen.",
  { buttons: [button("ticketauf", "Ticket öffnen", "🎫", 1)] }));

/* ---------- Starboard ---------- */
const amStern = new Map();
async function stern(reaction) {
  if (reaction.emoji.name !== "⭐" || !data.kanal.starboard) return;
  const m = reaction.message.partial ? await reaction.message.fetch() : reaction.message;
  // Nur was alle sehen dürfen: Aus Teamkanälen soll nichts nach draußen.
  if (m.guildId !== GUILD || m.channelId === data.kanal.starboard || !m.channel.permissionsFor(GUILD)?.has(P.ViewChannel)) return;
  const n = m.reactions.cache.get("⭐")?.count ?? 0;
  const da = data.sterne[m.id];
  if (!da && n < data.sternzahl) return;
  const foto = m.attachments.find((a) => a.contentType?.startsWith("image/"))?.url;
  const body = karte(`**⭐ ${n}** in <#${m.channelId}>\n<@${m.author.id}>: ${plain(m.content).slice(0, 3000)}`,
    { thumb: bild(m.author), bild: foto, buttons: [{ type: 2, style: 5, label: "Zur Nachricht", url: m.url }] });
  if (da) return client.rest.patch(`/channels/${data.kanal.starboard}/messages/${da}`, { body });
  data.sterne[m.id] = (await post(data.kanal.starboard, body)).id;
  save();
}
/** Pro Nachricht nacheinander, sonst stünde sie bei zwei schnellen Sternen doppelt da. */
const sternReihe = (r) => {
  if (r.message.guildId !== GUILD) return;
  const id = r.message.id;
  const p = (amStern.get(id) ?? Promise.resolve()).then(() => stern(r)).catch((e) => log("[starboard]", e.message))
    .finally(() => { if (amStern.get(id) === p) amStern.delete(id); });
  amStern.set(id, p);
};
client.on(Events.MessageReactionAdd, sternReihe);
client.on(Events.MessageReactionRemove, sternReihe);

/* ---------- Eigene Sprachkanäle ---------- */
async function tempLeer(c) {
  if (!c || !data.temp.includes(c.id) || c.members.size) return;
  data.temp = data.temp.filter((id) => id !== c.id); save();
  await c.delete("Leer").catch((e) => log("[sprachkanal]", e.message));
}
client.on(Events.VoiceStateUpdate, async (alt, neu) => {
  if (neu.guild.id !== GUILD || alt.channelId === neu.channelId) return;
  try {
    await tempLeer(alt.channel);
    if (!neu.channelId || neu.channelId !== data.kanal.sprache || neu.member.user.bot) return;
    const c = await neu.guild.channels.create({
      name: `🔊 ${neu.member.displayName}`.slice(0, 100), type: ChannelType.GuildVoice, parent: neu.channel.parentId,
      // Die Rechte des Startkanals gelten weiter, dazu darf die Person ihren Kanal umbenennen und begrenzen.
      permissionOverwrites: [
        ...neu.channel.permissionOverwrites.cache.filter((o) => o.id !== neu.id).values(),
        { id: neu.id, allow: [P.ManageChannels, P.Connect, P.ViewChannel] },
      ],
    });
    data.temp.push(c.id); save();
    await neu.setChannel(c).catch(() => {}); // schon wieder weg: gleich aufräumen
    await tempLeer(c);
  } catch (e) { log("[sprachkanal]", e.message); }
});

/* ---------- Statistik-Kanäle ---------- */
export const STATISTIK = {
  mitglieder: ["👥 Mitglieder", (g) => g.memberCount],
  hoerer: ["🎧 Hörer", (g, hoerer) => hoerer()],
  boosts: ["🚀 Boosts", (g) => g.premiumSubscriptionCount ?? 0],
};
/** Discord erlaubt zwei Umbenennungen in 10 Minuten, deshalb läuft das nur alle 10. */
export async function statistik(hoerer) {
  for (const [art, id] of Object.entries(data.statistik)) {
    const c = guild()?.channels.cache.get(id);
    if (!c) continue;
    try {
      const [name, wert] = STATISTIK[art];
      const neu = `${name}: ${await wert(guild(), hoerer) ?? "–"}`;
      if (c.name !== neu) await c.setName(neu);
    } catch (e) { log("[statistik]", e.message); }
  }
}
client.on(Events.ChannelDelete, (c) => {
  if (c.guildId !== GUILD) return;
  for (const gruppe of [data.statistik, data.kanal]) for (const [k, id] of Object.entries(gruppe)) if (id === c.id) delete gruppe[k];
  delete data.regeln[c.id];
  data.temp = data.temp.filter((id) => id !== c.id);
  save();
});

/* ---------- Gewinnspiele ---------- */
async function ziehen(id) {
  const g = data.gewinnspiele[id];
  const topf = [...g.teilnehmer], gewinner = [];
  while (topf.length && gewinner.length < g.anzahl) {
    const [wer] = topf.splice(randomInt(topf.length), 1);
    if (await guild().members.fetch(wer).catch(() => null)) gewinner.push(wer);
  }
  await client.rest.post(`/channels/${g.kanal}/messages`, { body: {
    content: gewinner.length
      ? `🎉 Glückwunsch ${gewinner.map((w) => `<@${w}>`).join(", ")}! Gewonnen: **${plain(g.preis)}**`
      : `Beim Gewinnspiel um **${plain(g.preis)}** hat niemand mitgemacht.`,
    message_reference: { message_id: id, fail_if_not_exists: false }, allowed_mentions: { users: gewinner },
  } });
}
const spielKarte = (g) => karte([
  `# 🎁 ${plain(g.preis)}`, `${g.anzahl === 1 ? "Eine Person gewinnt" : `${g.anzahl} Personen gewinnen`}. ` +
  (g.vorbei ? `Vorbei, ${g.teilnehmer.length} haben mitgemacht.` : `Ende <t:${Math.floor(g.ende / 1000)}:R> (<t:${Math.floor(g.ende / 1000)}:f>).`),
  `-# von <@${g.von}>`].join("\n"), g.vorbei ? { farbe: 0x5c5f66 } : { buttons: [button("mitmachen", "Mitmachen", "🎉", 1)] });
async function beenden(id) {
  const g = data.gewinnspiele[id];
  Object.assign(g, { vorbei: true, ende: Date.now() }); save();
  await ziehen(id);
  await client.rest.patch(`/channels/${g.kanal}/messages/${id}`, { body: spielKarte(g) });
}
/** Zieht fällige Gewinnspiele; 30 Tage nach dem Ende sind auch die Teilnehmer gelöscht. */
export async function gewinnspielePruefen() {
  for (const [id, g] of Object.entries(data.gewinnspiele)) {
    if (g.vorbei) { if (g.ende < Date.now() - 30 * 86_400_000) { delete data.gewinnspiele[id]; save(); } continue; }
    if (g.ende <= Date.now()) await beenden(id).catch((e) => log("[gewinnspiel]", e.message));
  }
}
async function gewinnspiel(i) {
  if (!hatRolle(i, LEITUNG)) return leise(i, "Gewinnspiele macht die Leitung.");
  const sub = i.options.getSubcommand();
  await i.deferReply({ flags: 64 });
  if (sub === "start") {
    const g = { kanal: i.channelId, preis: i.options.getString("preis"), anzahl: i.options.getInteger("gewinner") ?? 1,
      ende: Date.now() + i.options.getNumber("stunden") * 3_600_000, von: i.user.id, teilnehmer: [] };
    data.gewinnspiele[(await post(i.channelId, spielKarte(g))).id] = g; save();
    return i.editReply("Läuft.");
  }
  const id = i.options.getString("gewinnspiel");
  const g = Object.hasOwn(data.gewinnspiele, id) && data.gewinnspiele[id];
  if (!g || Boolean(g.vorbei) !== (sub === "neu-ziehen")) return i.editReply("Wähl bitte ein Gewinnspiel aus der Liste.");
  await (g.vorbei ? ziehen(id) : beenden(id));
  await i.editReply("Gezogen.");
}
async function mitmachen(i) {
  const g = data.gewinnspiele[i.message.id];
  if (!g || g.vorbei) return leise(i, "Das Gewinnspiel ist vorbei.");
  const dabei = g.teilnehmer.includes(i.user.id);
  g.teilnehmer = dabei ? g.teilnehmer.filter((t) => t !== i.user.id) : [...g.teilnehmer, i.user.id];
  save();
  await leise(i, dabei ? "Du bist wieder raus." : `Du bist dabei, viel Glück! Teilnehmer bisher: ${g.teilnehmer.length}. Noch mal drücken nimmt dich raus.`);
}

/* ---------- Eigene Befehle ---------- */
async function befehl(i) {
  const sub = i.options.getSubcommand();
  const name = i.options.getString("name").trim().toLowerCase();
  const da = Object.hasOwn(data.befehle, name) && data.befehle[name];
  await i.deferReply({ flags: 64 });
  if (sub === "loeschen") {
    if (!da) return i.editReply("Den Befehl gibt es nicht.");
    await i.guild.commands.delete(da.id).catch((e) => { if (e.code !== 10063) throw e; });
    delete data.befehle[name]; save();
    return i.editReply(`/${name} ist weg.`);
  }
  if (!/^[a-z0-9äöüß_-]{1,32}$/.test(name)) return i.editReply("Der Name darf nur Buchstaben, Zahlen, - und _ enthalten.");
  if (!da && (await i.guild.commands.fetch()).some((c) => c.name === name)) return i.editReply(`/${name} gibt es schon.`);
  if (!da && Object.keys(data.befehle).length >= 50) return i.editReply("Bei 50 eigenen Befehlen ist Schluss.");
  const { id } = await i.guild.commands.create({ name, description: i.options.getString("beschreibung") ?? "Info von VoltFM" });
  data.befehle[name] = { id, text: i.options.getString("text").replaceAll("\\n", "\n") }; save();
  await i.editReply(`/${name} ist bereit.`);
}

/* ---------- Changelog ---------- */
async function changelog(i) {
  if (!hatRolle(i, LEITUNG)) return leise(i, "Den Changelog schreibt die Leitung.");
  if (!data.kanal.changelog) return leise(i, "Der Changelog-Kanal ist noch nicht eingerichtet.");
  await i.showModal({ custom_id: "changelog", title: "Changelog", components: [input("titel", "Überschrift", 200), input("text", "Was ist neu? (Markdown geht)", 3500, 2)] });
}
async function changelogPosten(i) {
  if (!hatRolle(i, LEITUNG)) return leise(i, "Den Changelog schreibt die Leitung.");
  await i.deferReply({ flags: 64 });
  const m = await post(data.kanal.changelog, karte(`# 🛠️ ${text(i, "titel")}\n${text(i, "text")}\n-# <t:${Math.floor(Date.now() / 1000)}:D>`));
  await i.editReply(`Gepostet: ${link(data.kanal.changelog, m.id)}`);
}

const LAUFEND = { type: 3, name: "gewinnspiel", description: "Welches?", required: true, autocomplete: true };
const NAME = { type: 3, name: "name", description: "Name ohne Schrägstrich", required: true, max_length: 32 };
export const befehle = [
  { run: rang, name: "rang", description: "Dein Level und dein Platz", options: [{ type: 6, name: "person", description: "Von jemand anderem" }] },
  { run: bestenliste, name: "bestenliste", description: "Die zehn Aktivsten auf dem Server" },
  { run: vorschlag, name: "vorschlag", description: "Einen Vorschlag für VoltFM einreichen" },
  { run: changelog, name: "changelog", description: "Eine Neuerung im Changelog posten (Leitung)" },
  { run: gewinnspiel, name: "gewinnspiel", description: "Gewinnspiele (Leitung)",
    vorschlaege: (i) => Object.entries(data.gewinnspiele)
      .filter(([, g]) => Boolean(g.vorbei) === (i.options.getSubcommand() === "neu-ziehen")).map(([value, g]) => ({ name: g.preis, value })),
    options: [
      { type: 1, name: "start", description: "Gewinnspiel in diesem Kanal starten", options: [
        { type: 3, name: "preis", description: "Was gibt es zu gewinnen?", required: true, max_length: 100 },
        { type: 10, name: "stunden", description: "Wie lange läuft es?", required: true, min_value: 0.1, max_value: 1440 },
        { type: 4, name: "gewinner", description: "Wie viele gewinnen (Standard: 1)", min_value: 1, max_value: 20 }] },
      { type: 1, name: "beenden", description: "Sofort beenden und ziehen", options: [LAUFEND] },
      { type: 1, name: "neu-ziehen", description: "Nach dem Ende noch einmal ziehen", options: [LAUFEND] }] },
  { run: befehl, name: "befehl", description: "Eigene Befehle verwalten", default_member_permissions: String(P.ManageGuild),
    vorschlaege: () => Object.keys(data.befehle).map((n) => ({ name: n, value: n })),
    options: [
      { type: 1, name: "speichern", description: "Befehl anlegen oder ändern", options: [NAME,
        { type: 3, name: "text", description: "Die Antwort, \\n macht einen Zeilenumbruch", required: true, max_length: 1900 },
        { type: 3, name: "beschreibung", description: "Steht in der Befehlsliste", max_length: 100 }] },
      { type: 1, name: "loeschen", description: "Befehl löschen", options: [{ ...NAME, autocomplete: true }] }] },
];
/** Knöpfe und Formulare, nach dem Anfang ihrer custom_id. */
export const aktionen = {
  vorschlag: vorschlagPosten, entscheiden, ticketauf: ticketFormular, ticket: ticketOeffnen, ticketzu: ticketSchliessen,
  mitmachen, changelog: changelogPosten,
};

/** Beim Start: Kanäle aufräumen, die während einer Pause leer geworden sind. */
export const aufraeumen = () => Promise.all(data.temp.map((id) => tempLeer(guild()?.channels.cache.get(id))));
