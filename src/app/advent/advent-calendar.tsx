"use client";

import { useEffect, useState } from "react";
import { ButtonLink } from "@/components/common/button-link";
import { ADVENT_GRID_ORDER, type AdventDoorContent, type AdventPhase } from "@/lib/advent";

/**
 * Das Tuerchen-Raster. Welche Tueren offen sein duerfen, entscheidet der
 * Server: Er schickt nur deren Inhalte mit. Hier wird nur gemerkt, welche
 * man schon aufgemacht hat — im localStorage dieses Browsers, sonst nirgends.
 */
export function AdventCalendar({
  doors,
  openUpTo,
  today,
  year,
  phase,
}: {
  doors: AdventDoorContent[];
  openUpTo: number;
  today: number | null;
  year: number;
  phase: AdventPhase;
}) {
  const storageKey = `voltfm-advent-${year}`;
  const byDay = new Map(doors.map((door) => [door.day, door]));

  /** Erst nach dem Hydrieren bekannt — vorher sind alle Tueren zu. */
  const [opened, setOpened] = useState<Set<number>>(() => new Set());
  const [selected, setSelected] = useState<number | null>(null);
  const [hint, setHint] = useState<string | null>(null);

  useEffect(() => {
    let stored: number[] = [];
    try {
      const raw = window.localStorage.getItem(storageKey);
      const parsed: unknown = raw ? JSON.parse(raw) : [];
      if (Array.isArray(parsed)) stored = parsed.filter((n): n is number => typeof n === "number");
    } catch {
      // Privates Fenster oder gesperrter Speicher: dann eben ohne Erinnerung.
    }
    const timer = setTimeout(() => setOpened(new Set(stored.filter((day) => day <= openUpTo))), 0);
    return () => clearTimeout(timer);
  }, [storageKey, openUpTo]);

  function open(day: number) {
    if (day > openUpTo) {
      setSelected(null);
      setHint(`Tür ${day} geht am ${day}. Dezember auf.`);
      return;
    }
    setHint(null);
    setSelected(day);
    if (opened.has(day)) return;
    const next = new Set(opened).add(day);
    setOpened(next);
    try {
      window.localStorage.setItem(storageKey, JSON.stringify([...next].sort((a, b) => a - b)));
    } catch {
      // siehe oben
    }
  }

  const door = selected ? byDay.get(selected) : undefined;

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
      <ol className="grid grid-cols-4 gap-2 sm:grid-cols-6 sm:gap-3" aria-label="Türen des Adventskalenders">
        {ADVENT_GRID_ORDER.map((day) => {
          const locked = day > openUpTo;
          const isOpen = !locked && opened.has(day);
          const isToday = day === today;
          const content = byDay.get(day);
          const label = locked
            ? `Tür ${day}, geht am ${day}. Dezember auf`
            : isOpen
              ? `Tür ${day}: ${content?.title ?? ""}`
              : `Tür ${day} öffnen${isToday ? ", heute dran" : ""}`;

          return (
            <li key={day}>
              <button
                type="button"
                onClick={() => open(day)}
                aria-label={label}
                aria-disabled={locked || undefined}
                aria-pressed={selected === day}
                className={[
                  "relative flex aspect-square w-full sm:aspect-[5/4] flex-col justify-between rounded-[var(--radius)] p-2 text-left transition-colors sm:p-3",
                  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground",
                  locked
                    ? "well cursor-not-allowed text-muted/60"
                    : isOpen
                      ? "display-panel display-dots"
                      : isToday
                        ? "key bg-volt text-graphite"
                        : "key surface-card text-foreground hover:bg-surface-secondary",
                  selected === day ? "outline-2 outline-offset-2 outline-foreground" : "",
                ].join(" ")}
              >
                <span className={`font-dot text-2xl leading-none sm:text-3xl ${isOpen ? "text-volt" : ""}`}>{day}</span>
                {isOpen ? (
                  <span className="line-clamp-2 text-[0.7rem] leading-tight text-display-foreground sm:text-xs">
                    {content?.title}
                  </span>
                ) : (
                  <span className="font-meta opacity-70">{locked ? "zu" : isToday ? "heute" : "öffnen"}</span>
                )}
                {isToday && !isOpen && <span aria-hidden="true" className="led absolute top-2 right-2" />}
              </button>
            </li>
          );
        })}
      </ol>

      {/* Das Display zeigt, was hinter der Tuer steckt — am Handy ueber dem
          Raster, damit man nach dem Antippen nicht suchen muss. */}
      <div className="display-panel display-dots order-first min-h-44 rounded-[var(--radius)] p-5 lg:order-none lg:sticky lg:top-[calc(var(--header-height)+1.5rem)]" aria-live="polite">
        {door ? (
          <>
            <p className="font-meta text-display-muted">tür {door.day}</p>
            <h2 className="mt-2 font-display text-3xl text-display-foreground">{door.title}</h2>
            <p className="mt-3 leading-relaxed text-display-foreground/90">{door.text}</p>
            {door.href && (
              <div className="mt-5">
                <ButtonLink href={door.href} size="sm" external={door.href.startsWith("http")}>
                  {door.linkLabel}
                </ButtonLink>
              </div>
            )}
          </>
        ) : (
          <>
            <p className="font-meta text-display-muted">advent {year}</p>
            <p className="mt-3 font-dot text-2xl text-volt">
              {hint ??
                (phase === "running"
                  ? `Tür ${today} wartet`
                  : phase === "after"
                    ? "Alle Türen sind offen"
                    : "Ab 1. Dezember")}
            </p>
            <p className="mt-3 text-sm leading-relaxed text-display-foreground/80">
              {phase === "off"
                ? "Der Kalender schläft bis zum Advent."
                : "Tipp auf eine Tür. Was dahinter steckt, erscheint hier."}
            </p>
          </>
        )}
      </div>
    </div>
  );
}
