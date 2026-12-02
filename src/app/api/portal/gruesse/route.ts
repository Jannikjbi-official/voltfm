import { NextResponse } from "next/server";

import { greetings } from "@/db/collections";

/**
 * Freigegebene Hoerer-Gruesse fuer das Mitmachportal (portal.voltfm.xyz →
 * Team → Gruesse vorlesen). Dort haken die Moderatoren ab, was sie vorgelesen
 * haben; die Gruesse selbst bleiben hier.
 *
 * Nur, was auf /gruesse ohnehin oeffentlich steht: Text, gewaehlter Name, Zeit
 * und die Kennung (zum Abhaken). Nie die Konto-Kennung, nichts Unfreigegebenes.
 *
 *   GET /api/portal/gruesse?seit=2026-12-01T00:00:00.000Z
 *
 * `seit` hoechstens 30 Tage zurueck (Standard: 3 Tage), hoechstens 300 Gruesse.
 */

export const dynamic = "force-dynamic";

const DAY = 24 * 60 * 60 * 1000;

export async function GET(request: Request) {
  const now = Date.now();
  const param = new URL(request.url).searchParams.get("seit");
  const parsed = param ? new Date(param) : null;
  const since = new Date(
    Math.max(now - 30 * DAY, parsed && !Number.isNaN(parsed.getTime()) ? parsed.getTime() : now - 3 * DAY),
  );

  try {
    const docs = await greetings()
      .find({ status: "approved", createdAt: { $gte: since } }, { projection: { text: 1, name: 1, createdAt: 1 } })
      .sort({ createdAt: -1 })
      .limit(300)
      .toArray();
    return NextResponse.json(
      {
        seit: since.toISOString(),
        gruesse: docs.map((g) => ({ id: String(g._id), text: g.text, name: g.name, erstellt: g.createdAt.toISOString() })),
      },
      { headers: { "cache-control": "public, s-maxage=30, stale-while-revalidate=60" } },
    );
  } catch (error) {
    console.error("[portal/gruesse] nicht lesbar", error);
    return NextResponse.json({ error: "Gerade nicht verfuegbar." }, { status: 503, headers: { "cache-control": "no-store" } });
  }
}
