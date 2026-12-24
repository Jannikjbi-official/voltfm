"use client";

import { useEffect, useState } from "react";

/**
 * Countdown zur nächsten Sendung, während sie läuft ein Fortschrittsbalken,
 * danach ein Dank. Der erste Stand kommt vom Server (`serverNow`), damit
 * Server und Browser dasselbe zeigen; danach tickt die Uhr des Browsers.
 */
export function ShowCountdown({
  startsAt,
  endsAt,
  serverNow,
}: {
  startsAt: string;
  endsAt: string | null;
  serverNow: number;
}) {
  const [now, setNow] = useState(serverNow);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const start = Date.parse(startsAt);
  const end = endsAt ? Date.parse(endsAt) : start + 2 * 60 * 60 * 1000;

  if (now < start) {
    const { d, h, m, s } = split(start - now);
    const parts = [...(d ? [[d, d === 1 ? "tag" : "tage"]] : []), [h, "std"], [m, "min"], [s, "sek"]] as const;
    return (
      <div>
        <p className="font-meta text-display-muted">noch bis zum start</p>
        <p className="mt-2 flex flex-wrap items-end gap-x-4 gap-y-2" aria-live="off">
          {parts.map(([value, unit]) => (
            <span key={unit} className="flex items-baseline gap-1.5">
              <span className="font-dot text-4xl leading-none text-volt tabular-nums sm:text-5xl">
                {String(value).padStart(2, "0")}
              </span>
              <span className="font-meta text-display-muted">{unit}</span>
            </span>
          ))}
        </p>
        <p className="sr-only">
          Noch {d ? `${d} ${d === 1 ? "Tag" : "Tage"}, ` : ""}
          {h} Stunden und {m} Minuten bis zum Start.
        </p>
      </div>
    );
  }

  if (now < end) {
    const share = Math.min(1, (now - start) / (end - start));
    const { h, m } = split(end - now);
    return (
      <div>
        <p className="flex items-center gap-2 font-dot text-2xl text-volt sm:text-3xl">
          <span className="led motion-safe:animate-[vfm-pulse_1.6s_ease-in-out_infinite]" aria-hidden="true" />
          jetzt live
        </p>
        <div
          className="mt-3 h-2 overflow-hidden rounded-full bg-white/10"
          role="progressbar"
          aria-label="Fortschritt der Sendung"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(share * 100)}
        >
          <div className="h-full rounded-full bg-volt" style={{ width: `${share * 100}%` }} />
        </div>
        <p className="mt-2 font-meta text-display-muted">
          noch {h} std {String(m).padStart(2, "0")} min
        </p>
      </div>
    );
  }

  return <p className="font-dot text-2xl text-volt">danke fürs zuhören</p>;
}

function split(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000));
  return {
    d: Math.floor(total / 86_400),
    h: Math.floor((total % 86_400) / 3600),
    m: Math.floor((total % 3600) / 60),
    s: total % 60,
  };
}
