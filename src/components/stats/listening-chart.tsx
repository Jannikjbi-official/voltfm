"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";

import { formatStat, isRunning, monthLabel, type ListeningMonth } from "@/lib/listening-stats";

/*
 * Zwei Diagramme übereinander mit gemeinsamer Monatsachse statt einem mit zwei
 * y-Achsen: oben Hörstunden als Säulen, unten Hörer als Linie. Fährt man über
 * einen Monat (oder wählt ihn mit den Pfeiltasten), zeigt ein Hinweis beide Werte.
 * Läuft auf einem Display (immer dunkel), deshalb feste Display-Farben.
 */

const PAD = { left: 44, right: 12 };
const HOURS_H = 200;
const LISTENERS_H = 120;
const TITLE_H = 22;
const GAP = 34;
const AXIS_H = 26;
const HEIGHT = TITLE_H + HOURS_H + GAP + TITLE_H + LISTENERS_H + AXIS_H;

const VOLT = "var(--volt)";
const GRID = "rgba(255,255,255,0.08)";
const MUTED = "var(--display-muted)";
const INK = "var(--display-foreground)";
const SURFACE = "var(--display)";

/** Schrittweite der Achsenzahlen und eine Obergrenze knapp über dem Höchstwert. */
function scaleFor(max: number): { top: number; step: number; ticks: number[] } {
  const step = max > 2000 ? 1000 : max > 800 ? 500 : 100;
  const top = Math.max(step, Math.ceil((max * 1.08) / (step / 2)) * (step / 2));
  const ticks = Array.from({ length: Math.floor(top / step) + 1 }, (_, k) => k * step);
  return { top, step, ticks };
}

const number = new Intl.NumberFormat("de-DE");

export function ListeningChart({ months }: { months: ListeningMonth[] }) {
  const boxRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [active, setActive] = useState<number | null>(null);
  const liveId = useId();

  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width)));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const n = months.length;
  const plotW = Math.max(0, width - PAD.left - PAD.right);
  const band = n ? plotW / n : 0;
  const barW = Math.max(1, Math.min(24, band * 0.72, band - 2));
  const x = (i: number) => PAD.left + band * i + band / 2;

  const hours = scaleFor(Math.max(...months.map((m) => m.hours)));
  const listeners = scaleFor(Math.max(...months.map((m) => m.listeners)));

  const hoursTop = TITLE_H;
  const hoursBase = hoursTop + HOURS_H;
  const listTop = hoursBase + GAP + TITLE_H;
  const listBase = listTop + LISTENERS_H;
  const yHours = (v: number) => hoursBase - (v / hours.top) * HOURS_H;
  const yList = (v: number) => listBase - (v / listeners.top) * LISTENERS_H;

  const recordHours = months.reduce((b, m, i) => (m.hours > months[b].hours ? i : b), 0);
  const recordListeners = months.reduce((b, m, i) => (m.listeners > months[b].listeners ? i : b), 0);

  const linePath = months.map((m, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${yList(m.listeners).toFixed(1)}`).join("");
  const areaPath = `${linePath}L${x(n - 1).toFixed(1)},${listBase}L${x(0).toFixed(1)},${listBase}Z`;

  const pick = (event: PointerEvent<SVGSVGElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const i = Math.floor((event.clientX - rect.left - PAD.left) / band);
    setActive(i >= 0 && i < n ? i : null);
  };

  const onKey = (event: KeyboardEvent<HTMLDivElement>) => {
    const keys: Record<string, (i: number) => number> = {
      ArrowRight: (i) => Math.min(n - 1, i + 1),
      ArrowLeft: (i) => Math.max(0, i - 1),
      Home: () => 0,
      End: () => n - 1,
    };
    const move = keys[event.key];
    if (!move) return;
    event.preventDefault();
    setActive((i) => move(i ?? n - 1));
  };

  const current = active === null ? null : months[active];
  const tipLeft = active === null ? 0 : Math.min(Math.max(x(active) - 90, 0), Math.max(0, width - 180));

  return (
    <div
      ref={boxRef}
      tabIndex={0}
      onKeyDown={onKey}
      onBlur={() => setActive(null)}
      aria-describedby={liveId}
      aria-label="Diagramm Hörstunden und Hörer pro Monat. Mit den Pfeiltasten durch die Monate gehen."
      className="relative rounded-[3px] outline-none focus-visible:ring-2 focus-visible:ring-volt"
    >
      {width > 0 && (
        <svg
          width={width}
          height={HEIGHT}
          role="img"
          aria-label={`Hörstunden und Hörer pro Monat von ${monthLabel(months[0].month)} bis ${monthLabel(months[n - 1].month)}. Alle Werte stehen in der Tabelle darunter.`}
          onPointerMove={pick}
          onPointerLeave={() => setActive(null)}
          className="block touch-pan-y select-none"
        >
          {/* --- Hörstunden ------------------------------------------------ */}
          <text x={PAD.left} y={14} fill={INK} className="font-meta text-[11px]">hörstunden pro monat</text>
          {hours.ticks.map((v) => (
            <g key={`h${v}`}>
              <line x1={PAD.left} x2={width - PAD.right} y1={yHours(v)} y2={yHours(v)} stroke={GRID} strokeWidth={1} />
              <text x={PAD.left - 6} y={yHours(v) + 3.5} textAnchor="end" fill={MUTED} className="font-meta text-[10px] tabular-nums">
                {number.format(v)}
              </text>
            </g>
          ))}
          {months.map((m, i) => {
            const h = hoursBase - yHours(m.hours);
            if (h <= 0) return null;
            const r = Math.min(4, barW / 2, h);
            const x0 = x(i) - barW / 2;
            const y0 = yHours(m.hours);
            const d = `M${x0},${hoursBase}V${y0 + r}Q${x0},${y0} ${x0 + r},${y0}H${x0 + barW - r}Q${x0 + barW},${y0} ${x0 + barW},${y0 + r}V${hoursBase}Z`;
            const dim = active !== null && active !== i;
            return (
              <path
                key={m.month}
                d={d}
                fill={VOLT}
                opacity={dim ? 0.35 : isRunning(m.month) ? 0.6 : 1}
              />
            );
          })}
          {/* Nur der Rekord bekommt eine Zahl, der Rest steht im Hinweis und in der Tabelle. */}
          <text
            x={Math.min(x(recordHours), width - PAD.right - 2)}
            y={yHours(months[recordHours].hours) - 6}
            textAnchor={x(recordHours) > width - 60 ? "end" : "middle"}
            fill={INK}
            className="font-meta text-[11px] tabular-nums"
          >
            {number.format(months[recordHours].hours)}
          </text>

          {/* --- Hörer ------------------------------------------------------ */}
          <text x={PAD.left} y={hoursBase + GAP + 14} fill={INK} className="font-meta text-[11px]">hörer pro monat</text>
          {listeners.ticks.map((v) => (
            <g key={`l${v}`}>
              <line x1={PAD.left} x2={width - PAD.right} y1={yList(v)} y2={yList(v)} stroke={GRID} strokeWidth={1} />
              <text x={PAD.left - 6} y={yList(v) + 3.5} textAnchor="end" fill={MUTED} className="font-meta text-[10px] tabular-nums">
                {number.format(v)}
              </text>
            </g>
          ))}
          <path d={areaPath} fill={VOLT} opacity={0.1} />
          <path d={linePath} fill="none" stroke={VOLT} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
          <circle cx={x(recordListeners)} cy={yList(months[recordListeners].listeners)} r={4} fill={VOLT} stroke={SURFACE} strokeWidth={2} />
          <text
            x={x(recordListeners) - 8}
            y={yList(months[recordListeners].listeners) + 4}
            textAnchor="end"
            fill={INK}
            className="font-meta text-[11px] tabular-nums"
          >
            {number.format(months[recordListeners].listeners)}
          </text>

          {/* --- Monatsachse: erster Monat und jeder Januar ----------------- */}
          {months.map((m, i) =>
            i === 0 || m.month.endsWith("-01") ? (
              <g key={`x${m.month}`}>
                <line x1={x(i) - band / 2} x2={x(i) - band / 2} y1={listBase} y2={listBase + 5} stroke={MUTED} strokeWidth={1} />
                <text x={x(i) - band / 2 + 3} y={listBase + 17} fill={MUTED} className="font-meta text-[10px]">
                  {i === 0 && !m.month.endsWith("-01") && width >= 520 ? monthLabel(m.month, { short: true, running: false }) : m.month.slice(0, 4)}
                </text>
              </g>
            ) : null,
          )}

          {/* --- Auswahl: Linie durch beide Diagramme, Punkt auf der Hörerlinie */}
          {current && active !== null && (
            <g pointerEvents="none">
              <line x1={x(active)} x2={x(active)} y1={hoursTop} y2={listBase} stroke={MUTED} strokeWidth={1} />
              <circle cx={x(active)} cy={yList(current.listeners)} r={4} fill={VOLT} stroke={SURFACE} strokeWidth={2} />
            </g>
          )}
        </svg>
      )}

      {current && (
        <div
          className="pointer-events-none absolute top-0 z-10 w-[180px] rounded-[3px] border border-white/15 bg-black/90 px-3 py-2 text-sm text-display-foreground shadow-lg"
          style={{ left: tipLeft }}
        >
          <p className="font-meta text-display-muted">{monthLabel(current.month)}</p>
          <p className="mt-1 tabular-nums">
            <span className="font-dot text-volt">{formatStat(current.hours)}</span> Hörstunden
          </p>
          <p className="tabular-nums">
            <span className="font-dot text-volt">{formatStat(current.listeners)}</span> Hörer
          </p>
        </div>
      )}

      <p id={liveId} aria-live="polite" className="sr-only">
        {current ? `${monthLabel(current.month)}: ${formatStat(current.hours)} Hörstunden, ${formatStat(current.listeners)} Hörer` : ""}
      </p>
      {width === 0 && <div style={{ height: HEIGHT }} aria-hidden="true" />}
    </div>
  );
}
