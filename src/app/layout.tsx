import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Doto, Instrument_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";

import { cookies } from "next/headers";
import { after } from "next/server";
import { ThemeProvider } from "@/components/layout/theme-provider";
import { THEME_COOKIE, normalizeTheme } from "@/lib/theme";
import { Providers } from "@/components/layout/providers";
import { SiteChrome } from "@/components/layout/site-chrome";
import { Header } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";
import { RadioPlayerProvider } from "@/components/radio/player-provider";
import { StickyPlayer } from "@/components/radio/sticky-player";
import { getRadioSnapshot } from "@/services/radio";
import { getAccountAvatar } from "@/services/content/account";
import { getStreamUrl } from "@/services/radio/stream";
import { isPlayerEmbedded } from "@/services/settings/player";
import { announceDueArticles } from "@/services/discord/news";
import { postDueGreetings } from "@/services/discord/greetings";
import { buildMainNav, buildMoreNav, site } from "@/lib/site";
import { isChristmasSeason } from "@/lib/advent";
import { isChristmasDecorPaused } from "@/lib/show-break";
import { MitmachenScript } from "@/components/common/mitmachen-script";

/* Vier Schriften, alle von next/font beim Build abgelegt und von der eigenen
   Domain ausgeliefert — der Browser fragt Google nicht.
   Bricolage Grotesque fuer Ueberschriften, Instrument Sans fuer Text,
   JetBrains Mono fuer die Beschriftung am Gehaeuse, Doto (Punktmatrix) fuer
   alles, was auf einem Display steht. */
const bricolage = Bricolage_Grotesque({
  variable: "--font-bricolage",
  subsets: ["latin", "latin-ext"],
  axes: ["opsz", "wdth"],
  display: "swap",
});

const instrument = Instrument_Sans({
  variable: "--font-instrument",
  subsets: ["latin", "latin-ext"],
  axes: ["wdth"],
  display: "swap",
});

const jetbrains = JetBrains_Mono({
  variable: "--font-jetbrains",
  subsets: ["latin", "latin-ext"],
  display: "swap",
});

const doto = Doto({
  variable: "--font-doto",
  subsets: ["latin", "latin-ext"],
  weight: ["700", "800", "900"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: {
    default: `${site.name} — ${site.tagline}`,
    template: `%s | ${site.name}`,
  },
  description: site.description,
  applicationName: site.name,
  alternates: {
    canonical: "/",
    types: { "application/rss+xml": [{ url: "/news/feed.xml", title: `${site.name} News` }] },
  },
  openGraph: {
    type: "website",
    locale: site.locale,
    siteName: site.name,
    title: `${site.name} — ${site.tagline}`,
    description: site.description,
    url: site.url,
  },
  twitter: {
    card: "summary_large_image",
    title: `${site.name} — ${site.tagline}`,
    description: site.description,
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  // Aluminium — die Farbe des Gehaeuses im Standard (hell).
  themeColor: "#d9dcdf",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  // Both resolved on the server: the radio snapshot so the first paint already
  // shows what is on air, and the theme so the correct colours are in the HTML
  // itself — no inline script, no flash, no hydration mismatch.
  const [snapshot, cookieStore, account, playerEmbedded] = await Promise.all([
    getRadioSnapshot(),
    cookies(),
    /* Das Kontobild kommt vom Server: Bei einer Anmeldung per Benutzername ist
       `user.image` leer, das Bild liegt dann am Moderatorenprofil. Der
       Client-Baustein kann das nicht nachschlagen. */
    getAccountAvatar(),
    /* Player auf der Seite oder Link zu lautstation.de: Admin → Einstellungen. */
    isPlayerEmbedded(),
  ]);
  const theme = normalizeTheme(cookieStore.get(THEME_COOKIE)?.value);

  /* Neue Beitraege im Discord ankuendigen — nach der Antwort, und hoechstens
     einmal pro Minute. So gehen auch Beitraege mit spaeterem Datum raus,
     sobald sie live sind, ohne dass es dafuer einen Cronjob braucht. */
  after(() => announceDueArticles());
  /* Dasselbe fuer freigegebene Gruesse, die noch nicht im Discord stehen. */
  after(() => postDueGreetings());

  return (
    /* HeroUI liest beides: die Klasse und data-theme. Beides kommt aus dem
       Cookie, also stimmt schon das erste HTML — ohne Skript, ohne Flackern. */
    <html lang={site.lang} data-theme={theme} className={`${bricolage.variable} ${instrument.variable} ${jetbrains.variable} ${doto.variable} ${theme}`}>
      <body className="bg-background text-foreground">
        <ThemeProvider initialTheme={theme}>
          <Providers>
            <RadioPlayerProvider streamUrl={getStreamUrl()} initialSnapshot={snapshot} embedAllowed={playerEmbedded}>
              {/* Im Admin ohne Kopfzeile, Footer und Player — siehe SiteChrome. */}
              <SiteChrome
                header={<Header nav={buildMainNav()} more={buildMoreNav()} festive={isChristmasSeason() && !isChristmasDecorPaused()} account={account} />}
                footer={<Footer />}
                player={<StickyPlayer />}
              >
                {children}
              </SiteChrome>
            </RadioPlayerProvider>
          </Providers>
        </ThemeProvider>
        {/* Mitmach-Widget des Portals: fuellt [data-voltfm-mitmachen] auf allen Seiten. */}
        <MitmachenScript />
      </body>
    </html>
  );
}
