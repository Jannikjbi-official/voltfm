import { NextResponse } from "next/server";

import { plays } from "@/db/collections";

/**
 * Was auf VoltFM gelaufen ist (die Mitschrift aus src/services/plays) – fuer
 * das Mitmachportal: Es gleicht damit Songwuensche ab („lief um 20:14“) und
 * schliesst Luecken, wenn sein eigener Abruf von laut.fm mal ausgefallen ist.
 * Dieselben Daten wie auf /gespielt.
 *
 *   GET /api/portal/gespielt?seit=2026-12-02T12:00:00.000Z
 *
 * `seit` hoechstens 7 Tage zurueck (Standard: 6 Stunden), hoechstens 1000 Songs.
 */

export const dynamic = "force-dynamic";

const HOUR = 60 * 60 * 1000;

export async function GET(request: Request) {
  const now = Date.now();
  const param = new URL(request.url).searchParams.get("seit");
  const parsed = param ? new Date(param) : null;
  const since = new Date(
    Math.max(now - 7 * 24 * HOUR, parsed && !Number.isNaN(parsed.getTime()) ? parsed.getTime() : now - 6 * HOUR),
  );

  try {
    const docs = await plays()
      .find({ startedAt: { $gte: since } }, { projection: { _id: 0, title: 1, artist: 1, startedAt: 1 } })
      .sort({ startedAt: 1 })
      .limit(1000)
      .toArray();
    return NextResponse.json(
      {
        seit: since.toISOString(),
        songs: docs.map((p) => ({ titel: p.title, interpret: p.artist, beginn: p.startedAt.toISOString() })),
      },
      { headers: { "cache-control": "public, s-maxage=60, stale-while-revalidate=120" } },
    );
  } catch (error) {
    console.error("[portal/gespielt] nicht lesbar", error);
    return NextResponse.json({ error: "Gerade nicht verfuegbar." }, { status: 503, headers: { "cache-control": "no-store" } });
  }
}
