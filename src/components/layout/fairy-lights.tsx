/**
 * Lichterkette an der Unterkante der Kopfzeile, vom 1. Dezember bis
 * 6. Januar (`isChristmasSeason` in src/lib/advent.ts). Die Kante der
 * Kopfzeile ist der Draht, die Birnen haengen darunter.
 *
 * Reiner Schmuck: fuer Screenreader unsichtbar, faengt keine Klicks ab und
 * steht still, wenn jemand weniger Bewegung eingestellt hat.
 */
const COLORS = ["bg-led", "bg-volt", "bg-bulb-green", "bg-bulb-blue"] as const;
/** Mit 27 px Abstand genug fuer breite Bildschirme; der Rest wird abgeschnitten. */
const BULBS = 90;

export function FairyLights() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 top-full flex h-4 gap-[22px] overflow-hidden px-3"
    >
      {Array.from({ length: BULBS }, (_, index) => (
        <span
          key={index}
          className={`flex shrink-0 flex-col items-center ${index % 2 ? "pt-0.5" : ""}`}
        >
          {/* Fassung */}
          <span className="h-[3px] w-[5px] rounded-[1px] bg-graphite/70" />
          {/* Birne */}
          <span
            className={`h-[9px] w-[6px] rounded-full ${COLORS[index % COLORS.length]} animate-[vfm-twinkle_2.4s_ease-in-out_infinite] [animation-delay:var(--bulb-delay)] motion-reduce:animate-none`}
            style={{ "--bulb-delay": `${-((index * 7) % 12) * 0.2}s` } as React.CSSProperties}
          />
        </span>
      ))}
    </div>
  );
}
