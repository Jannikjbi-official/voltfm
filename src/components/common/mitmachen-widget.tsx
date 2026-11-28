"use client";

import { useEffect } from "react";
import { cn } from "@heroui/react";

declare global {
  interface Window {
    VoltfmMitmachen?: { refresh: () => void };
  }
}

/**
 * Platzhalter fuer das Mitmach-Widget des VoltFM-Portals (eigenes Projekt,
 * `site.portalUrl`). Das Skript dazu laedt das Root-Layout einmal
 * (`MitmachenScript`); es fuellt jeden `[data-voltfm-mitmachen]` im Shadow
 * DOM und uebernimmt nur die Schrift der Seite. Hell/Dunkel liest es selbst
 * aus `<html data-theme>` bzw. der Klasse `.dark`.
 *
 * Nach einem Seitenwechsel ohne Neuladen beobachtet das Skript neue
 * Platzhalter selbst; `refresh()` ist nur die Absicherung, falls es schon
 * geladen war, bevor dieser Baustein im DOM stand.
 */
export function MitmachenWidget({
  layout = "card",
  sendung,
  title,
  className,
}: {
  layout?: "card" | "compact";
  /** false blendet „Sendung vorschlagen“ aus, true zeigt es ausdruecklich. */
  sendung?: boolean;
  title?: string;
  className?: string;
}) {
  useEffect(() => {
    window.VoltfmMitmachen?.refresh();
  }, []);

  return (
    <div
      data-voltfm-mitmachen=""
      data-layout={layout === "compact" ? "compact" : undefined}
      data-sendung={sendung === undefined ? undefined : String(sendung)}
      data-title={title}
      className={cn("w-full max-w-[760px]", className)}
    />
  );
}
