import Script from "next/script";
import { site } from "@/lib/site";

/**
 * Das Skript des Mitmach-Widgets, einmal fuer alle Seiten. Es kommt vom
 * eigenen VoltFM-Portal (kein fremder Anbieter), setzt keine Cookies und holt
 * nur oeffentliche Daten — siehe Datenschutzerklaerung.
 */
export function MitmachenScript() {
  return <Script src={new URL("embed.js", site.portalUrl).toString()} strategy="afterInteractive" />;
}
