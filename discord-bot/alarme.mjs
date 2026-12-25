// YouTube-Videos, Twitch-Streams und wiederkehrende Nachrichten.
import { client, data, env, karte, log, plain, post, save } from "./kern.mjs";

const hole = (url, init) => fetch(url, { signal: AbortSignal.timeout(10_000), ...init });
const entities = (t) => t.replace(/&(amp|lt|gt|quot|#39|apos);/g, (_, e) => ({ amp: "&", lt: "<", gt: ">", quot: '"' })[e] ?? "'");

/** Der RSS-Feed eines YouTube-Kanals: Name und die letzten Videos, neueste zuerst. */
export async function youtubeFeed(id) {
  const r = await hole(`https://www.youtube.com/feeds/videos.xml?channel_id=${id}`);
  if (!r.ok) throw new Error(`YouTube antwortet ${r.status}`);
  const xml = await r.text();
  return {
    name: entities(xml.match(/<title>(.*?)<\/title>/)?.[1] ?? id),
    videos: [...xml.matchAll(/<entry>[\s\S]*?<yt:videoId>(.*?)<\/yt:videoId>[\s\S]*?<title>(.*?)<\/title>/g)].map(([, v, t]) => ({ id: v, titel: entities(t) })),
  };
}
export async function youtube() {
  for (const y of data.youtube) {
    try {
      const { name, videos } = await youtubeFeed(y.id);
      for (const v of videos.filter((v) => !y.gesehen.includes(v.id)).reverse()) {
        // Als normale Nachricht, damit Discord den Player darunter zeigt.
        await post(y.kanal, {
          content: `${y.rolle ? `<@&${y.rolle}> ` : ""}📺 **${plain(name)}** hat ein neues Video: **${plain(v.titel)}**\nhttps://www.youtube.com/watch?v=${v.id}`,
          allowed_mentions: { roles: y.rolle ? [y.rolle] : [] },
        });
        y.gesehen = [v.id, ...y.gesehen].slice(0, 50); save();
      }
    } catch (e) { log(`[youtube] ${y.id}:`, e.message); }
  }
}

const ID = env("TWITCH_CLIENT_ID"), SECRET = env("TWITCH_CLIENT_SECRET");
export const TWITCH_BEREIT = Boolean(ID && SECRET);
let token = null;
async function twitchStreams(namen) {
  if (!token) {
    const r = await hole("https://id.twitch.tv/oauth2/token", { method: "POST", body: new URLSearchParams({ client_id: ID, client_secret: SECRET, grant_type: "client_credentials" }) });
    if (!r.ok) throw new Error(`Anmeldung abgelehnt (${r.status})`);
    token = (await r.json()).access_token;
  }
  const r = await hole(`https://api.twitch.tv/helix/streams?${namen.map((n) => `user_login=${n}`).join("&")}`, { headers: { "Client-Id": ID, Authorization: `Bearer ${token}` } });
  if (r.status === 401) token = null; // abgelaufen, der nächste Durchlauf holt einen neuen
  if (!r.ok) throw new Error(`Twitch antwortet ${r.status}`);
  return (await r.json()).data;
}
export async function twitch() {
  if (!TWITCH_BEREIT || !data.twitch.length) return;
  try {
    const live = await twitchStreams(data.twitch.map((t) => t.name));
    for (const t of data.twitch) {
      const s = live.find((l) => l.user_login === t.name);
      // Nach einem Abbruch hat derselbe Stream eine neue ID: höchstens eine Meldung pro Stunde.
      if (!s || s.id === t.stream || Date.now() - (t.zeit ?? 0) < 3_600_000) continue;
      try {
        await post(t.kanal, karte(`## 🟣 ${plain(s.user_name)} ist live auf Twitch\n${plain(s.title)}${s.game_name ? `\n-# ${plain(s.game_name)}` : ""}`, {
          farbe: 0x9146ff, ping: t.rolle && `<@&${t.rolle}>`,
          bild: `${s.thumbnail_url.replace("{width}", 1280).replace("{height}", 720)}?t=${Date.now()}`,
          buttons: [{ type: 2, style: 5, label: "Zuschauen", url: `https://twitch.tv/${t.name}` }],
        }));
        Object.assign(t, { stream: s.id, zeit: Date.now() }); save();
      } catch (e) { log(`[twitch] ${t.name}:`, e.message); }
    }
  } catch (e) { log("[twitch]", e.message); }
}

/** Schickt fällige Nachrichten, aber nie zweimal hintereinander, wenn dazwischen niemand etwas geschrieben hat. */
export async function autoNachrichten() {
  for (const a of data.auto) {
    if (a.naechste > Date.now()) continue;
    a.naechste = Date.now() + a.stunden * 3_600_000; save();
    try {
      const [letzte] = await client.rest.get(`/channels/${a.kanal}/messages?limit=1`);
      if (!letzte || letzte.id !== a.letzte) a.letzte = (await post(a.kanal, karte(a.text))).id;
    } catch (e) { log("[auto-nachricht]", e.message); }
  }
}
