import "server-only";

import { cache } from "react";
import { events } from "@/db/collections";
import { SHOW_LOOKAHEAD_MS } from "@/lib/christmas";

export interface FeaturedShow {
  slug: string;
  title: string;
  startsAt: string;
  endsAt: string | null;
}

/**
 * Die Sendung, die gerade läuft oder als Nächstes kommt (höchstens 36 Stunden
 * voraus), aus den Events. Abgesagte zählen nicht. Dient der Weihnachtsbühne,
 * dem Gruß „in die Sendung“ und dem Sendungspult.
 */
export const getFeaturedShow = cache(async (): Promise<FeaturedShow | null> => {
  const now = new Date();
  try {
    const doc = await events().findOne(
      {
        status: { $ne: "cancelled" },
        startsAt: { $lte: new Date(now.getTime() + SHOW_LOOKAHEAD_MS) },
        $or: [{ endsAt: { $gte: now } }, { endsAt: null, startsAt: { $gte: new Date(now.getTime() - 2 * 60 * 60 * 1000) } }],
      },
      { sort: { startsAt: 1 }, projection: { slug: 1, title: 1, startsAt: 1, endsAt: 1 } },
    );
    if (!doc) return null;
    return { slug: doc.slug, title: doc.title, startsAt: doc.startsAt.toISOString(), endsAt: doc.endsAt ? doc.endsAt.toISOString() : null };
  } catch (error) {
    console.error("[sendung] nicht lesbar", error);
    return null;
  }
});

/** Für eine bestimmte Sendung, etwa im Sendungspult über ?sendung=<slug>. */
export async function getShowBySlug(slug: string): Promise<FeaturedShow | null> {
  try {
    const doc = await events().findOne({ slug }, { projection: { slug: 1, title: 1, startsAt: 1, endsAt: 1 } });
    if (!doc) return null;
    return { slug: doc.slug, title: doc.title, startsAt: doc.startsAt.toISOString(), endsAt: doc.endsAt ? doc.endsAt.toISOString() : null };
  } catch {
    return null;
  }
}
