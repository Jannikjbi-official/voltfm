import { NextResponse } from "next/server";
import { listPartners } from "@/services/content/partners";
import { site } from "@/lib/site";

/**
 * Öffentliche Partnerliste für den Discord-Bot (Kanal 📃┃partnerliste): nur aktive Partner,
 * nur das, was auch auf /partner öffentlich steht. Kurz zwischengespeichert.
 */
export const dynamic = "force-dynamic";

export async function GET() {
  const partner = (await listPartners()).map((p) => ({
    name: p.name,
    slug: p.slug,
    kurz: p.kurz,
    url: `${site.canonicalUrl}/partner/${p.slug}`,
    logo: p.logo ? new URL(p.logo, site.canonicalUrl).toString() : null,
    links: (p.links ?? []).filter((l) => /^https:\/\//.test(l.url)).map((l) => ({ label: l.label, url: l.url })),
  }));
  return NextResponse.json(
    { partner },
    { headers: { "cache-control": "public, s-maxage=300, stale-while-revalidate=600" } },
  );
}
