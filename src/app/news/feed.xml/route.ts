import { listArticles, getCategoryNames } from "@/services/content";
import { site } from "@/lib/site";

/**
 * RSS-Feed der News (/news/feed.xml) — fuer Feedreader, Discord-Bots und alle,
 * die nicht jeden Tag nachsehen wollen. Die letzten 20 veroeffentlichten
 * Beitraege, alle zehn Minuten neu gebaut.
 *
 * Der Volltext steht in <content:encoded>. Er ist dasselbe bereinigte HTML wie
 * auf der Seite; nur relative Adressen (Bilder ueber /api/bilder, interne
 * Links) werden absolut, weil ein Feedreader sie sonst nicht aufloesen kann.
 */
export const revalidate = 600;

const LIMIT = 20;

function escapeXml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

/** CDATA darf die Endmarke nicht enthalten — notfalls aufteilen. */
function cdata(text: string): string {
  return `<![CDATA[${text.replace(/]]>/g, "]]]]><![CDATA[>")}]]>`;
}

function absolutize(html: string, base: string): string {
  return html.replace(/\s(src|href)="\/(?!\/)/g, ` $1="${base}/`);
}

export async function GET() {
  const base = site.url.replace(/\/$/, "");
  const [{ items }, categoryNames] = await Promise.all([
    listArticles({ perPage: LIMIT }),
    getCategoryNames(),
  ]);

  const entries = items
    .map((article) => {
      const link = `${base}/news/${article.slug}`;
      const date = new Date(article.publishedAt ?? article.updatedAt).toUTCString();
      const category = categoryNames[article.categorySlug];
      const cover = article.coverImage
        ? `<p><img src="${escapeXml(new URL(article.coverImage, `${base}/`).toString())}" alt="${escapeXml(article.coverAlt ?? "")}" /></p>`
        : "";
      return [
        "    <item>",
        `      <title>${escapeXml(article.title)}</title>`,
        `      <link>${link}</link>`,
        `      <guid isPermaLink="true">${link}</guid>`,
        `      <pubDate>${date}</pubDate>`,
        `      <dc:creator>${escapeXml(article.authorName)}</dc:creator>`,
        category ? `      <category>${escapeXml(category)}</category>` : null,
        `      <description>${escapeXml(article.excerpt)}</description>`,
        `      <content:encoded>${cdata(cover + absolutize(article.content, base))}</content:encoded>`,
        "    </item>",
      ]
        .filter(Boolean)
        .join("\n");
    })
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:content="http://purl.org/rss/1.0/modules/content/" xmlns:dc="http://purl.org/dc/elements/1.1/">
  <channel>
    <title>${escapeXml(`${site.name} News`)}</title>
    <link>${base}/news</link>
    <atom:link href="${base}/news/feed.xml" rel="self" type="application/rss+xml" />
    <description>${escapeXml(site.description)}</description>
    <language>de-DE</language>
${items[0] ? `    <lastBuildDate>${new Date(items[0].publishedAt ?? items[0].updatedAt).toUTCString()}</lastBuildDate>\n` : ""}${entries}
  </channel>
</rss>
`;

  return new Response(xml, {
    headers: {
      "content-type": "application/rss+xml; charset=utf-8",
      "cache-control": "public, s-maxage=600, stale-while-revalidate=1800",
    },
  });
}
