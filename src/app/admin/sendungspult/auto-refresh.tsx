"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

/**
 * Holt das Pult alle 20 Sekunden neu, solange der Tab sichtbar ist. So
 * tauchen neue Grüße auf, ohne dass jemand während der Sendung neu lädt.
 * Daneben läuft die Uhr.
 */
export function PultClock({ serverNow }: { serverNow: number }) {
  const router = useRouter();
  const [now, setNow] = useState(serverNow);
  useEffect(() => {
    const tick = window.setInterval(() => setNow(Date.now()), 1000);
    const refresh = window.setInterval(() => {
      if (document.visibilityState === "visible") router.refresh();
    }, 20_000);
    return () => {
      window.clearInterval(tick);
      window.clearInterval(refresh);
    };
  }, [router]);

  const time = new Intl.DateTimeFormat("de-DE", { timeZone: "Europe/Berlin", hour: "2-digit", minute: "2-digit", second: "2-digit" }).format(now);
  return (
    <div>
      <p className="font-meta text-display-muted">senderzeit</p>
      <p className="mt-1 font-dot text-4xl leading-none text-volt tabular-nums sm:text-5xl">{time}</p>
      <p className="mt-2 font-meta text-display-muted">aktualisiert sich alle 20 sekunden</p>
    </div>
  );
}
