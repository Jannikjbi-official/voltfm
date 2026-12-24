import { ButtonLink } from "@/components/common/button-link";
import { ShowCountdown } from "@/components/home/show-countdown";
import { Icon, GreetingIcon, GiftIcon, CalendarIcon } from "@/lib/icons";
import type { HolidayPhase } from "@/lib/christmas";
import type { FeaturedShow } from "@/services/content/featured-show";

const KICKER: Record<Exclude<HolidayPhase, "off">, string> = {
  heiligabend: "heiligabend",
  feiertage: "weihnachten",
};

/** „Freitag, 25. Dezember, 12 bis 24 Uhr“, in Senderzeit. */
function showWhen(show: FeaturedShow): string {
  const start = new Date(show.startsAt);
  const day = new Intl.DateTimeFormat("de-DE", { timeZone: "Europe/Berlin", weekday: "long", day: "numeric", month: "long" }).format(start);
  const hour = (d: Date, end = false) => {
    const [h, m] = new Intl.DateTimeFormat("de-DE", { timeZone: "Europe/Berlin", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
      .format(d)
      .split(":")
      .map(Number);
    const hh = end && h === 0 && m === 0 ? 24 : h;
    return m ? `${hh}:${String(m).padStart(2, "0")}` : String(hh);
  };
  return show.endsAt ? `${day}, ${hour(start)} bis ${hour(new Date(show.endsAt), true)} Uhr` : `${day}, ab ${hour(start)} Uhr`;
}

/**
 * Die Weihnachtsbühne über der Startseite, vom 24. bis 26. Dezember: ein
 * Display mit Lichterbaum, Gruß und der nächsten Sendung samt Countdown.
 */
export function ChristmasStage({
  phase,
  show,
  serverNow,
}: {
  phase: Exclude<HolidayPhase, "off">;
  show: FeaturedShow | null;
  serverNow: number;
}) {
  return (
    <section className="shell pt-2" aria-labelledby="weihnachten-titel">
      <div className="display-panel display-dots relative overflow-hidden rounded-[var(--radius)] p-6 sm:p-10">
        <Snow />
        <div className="relative grid items-center gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <p className="flex items-center gap-2 font-meta text-display-muted">
              <span className="led" aria-hidden="true" />
              {KICKER[phase]}
            </p>
            <h2 id="weihnachten-titel" className="mt-4 font-display text-5xl leading-[0.95] text-display-foreground sm:text-7xl">
              Frohe
              <span className="block text-volt">Weihnachten</span>
            </h2>
            <p className="mt-5 max-w-xl text-lg text-display-foreground/85">
              {phase === "heiligabend"
                ? `Schön, dass du da bist. Wir wünschen dir und deinen Leuten ruhige Feiertage und gute Musik dazu. Danke, dass du ${new Date(serverNow).getFullYear()} bei VoltFM reingehört hast.`
                : "Wir hoffen, du hattest einen schönen Heiligabend. Bei uns läuft das Radio die ganzen Feiertage durch, rund um die Uhr."}
            </p>

            {show && (
              <div className="mt-7 border-t border-white/10 pt-6">
                <p className="font-meta text-display-muted">live bei voltfm</p>
                <p className="mt-1.5 font-display text-2xl text-display-foreground sm:text-3xl">{show.title}</p>
                <p className="mt-1 font-dot text-lg text-volt">{showWhen(show)}</p>
                <div className="mt-5">
                  <ShowCountdown startsAt={show.startsAt} endsAt={show.endsAt} serverNow={serverNow} />
                </div>
              </div>
            )}

            <div className="mt-7 flex flex-wrap gap-2">
              {show && (
                <ButtonLink href="/gruesse#gruss-schicken" variant="primary">
                  <Icon icon={GreetingIcon} />
                  Gruß in die Sendung
                </ButtonLink>
              )}
              {show && (
                <ButtonLink href={`/events/${show.slug}`} variant="secondary">
                  <Icon icon={CalendarIcon} />
                  Zur Sendung
                </ButtonLink>
              )}
              {phase === "heiligabend" && (
                <ButtonLink href="/advent" variant="secondary">
                  <Icon icon={GiftIcon} />
                  Tür 24 öffnen
                </ButtonLink>
              )}
            </div>
          </div>

          <div className="hidden justify-center lg:col-span-5 lg:flex">
            <LightTree />
          </div>
        </div>
      </div>
    </section>
  );
}

/* Der Baum aus dem Weihnachtsbanner: Leisten wie auf einer Frontplatte,
   darauf Lämpchen, die versetzt aufleuchten. Die Positionen sind fest,
   damit Server und Browser dasselbe zeichnen. */
const ROWS: { w: number; bulbs: number[] }[] = [
  { w: 36, bulbs: [0.5] },
  { w: 80, bulbs: [0.5] },
  { w: 136, bulbs: [0.5] },
  { w: 140, bulbs: [0.28, 0.72] },
  { w: 184, bulbs: [0.35, 0.75] },
  { w: 240, bulbs: [0.3, 0.76] },
  { w: 244, bulbs: [0.2, 0.48, 0.86] },
  { w: 290, bulbs: [0.23, 0.5, 0.86] },
  { w: 346, bulbs: [0.25, 0.53, 0.88] },
  { w: 350, bulbs: [0.15, 0.43, 0.62, 0.84] },
  { w: 396, bulbs: [0.15, 0.33, 0.66, 0.9] },
  { w: 452, bulbs: [0.14, 0.43, 0.57, 0.84] },
  { w: 456, bulbs: [0.17, 0.32, 0.46, 0.7, 0.83] },
];

function LightTree() {
  const width = 480;
  const rowH = 39;
  const top = 128;
  let bulbIndex = 0;
  return (
    <svg viewBox={`0 0 ${width} ${top + ROWS.length * rowH + 70}`} className="h-auto w-full max-w-[22rem]" aria-hidden="true">
      {/* Stern: der VoltFM-Blitz */}
      <path
        d="M 212 22 L 290 78 L 212 134 Z"
        className="fill-volt"
        transform="translate(-8 -10)"
      />
      <path d="M 226 52 L 210 88 L 232 86 L 220 116 L 250 74 L 228 76 L 240 52 Z" className="fill-display" transform="translate(-8 -10)" />
      {ROWS.map((row, i) => {
        const y = top + i * rowH;
        const x = (width - row.w) / 2;
        return (
          <g key={i}>
            <rect x={x} y={y} width={row.w} height={22} rx={4} className="fill-display-foreground/85" />
            {row.bulbs.map((at) => {
              const delay = ((bulbIndex++ * 0.37) % 2.4).toFixed(2);
              return (
                <circle
                  key={at}
                  cx={x + row.w * at}
                  cy={y + 11}
                  r={8}
                  strokeWidth={3}
                  className="fill-volt stroke-display animate-[vfm-twinkle_2.4s_ease-in-out_infinite] motion-reduce:animate-none"
                  style={{ animationDelay: `${delay}s` }}
                />
              );
            })}
          </g>
        );
      })}
      {/* Stamm und Boden */}
      <rect x={width / 2 - 24} y={top + ROWS.length * rowH + 4} width={48} height={52} rx={4} className="fill-volt" />
      <rect x={0} y={top + ROWS.length * rowH + 56} width={width} height={4} rx={2} className="fill-volt" />
    </svg>
  );
}

/* Leiser Schnee: ein paar Punkte, die durchs Display rieseln. Ohne Bewegung
   (prefers-reduced-motion) gibt es keinen. */
const FLAKES = Array.from({ length: 28 }, (_, i) => ({
  left: (i * 37) % 100,
  size: 2 + (i % 3),
  duration: 9 + ((i * 7) % 8),
  delay: -((i * 1.9) % 14),
  opacity: 0.25 + ((i * 13) % 50) / 100,
}));

function Snow() {
  return (
    <div className="pointer-events-none absolute inset-0 motion-reduce:hidden" aria-hidden="true">
      {FLAKES.map((flake, i) => (
        <span
          key={i}
          className="absolute -top-2 rounded-full bg-display-foreground animate-[vfm-snow_linear_infinite]"
          style={{
            left: `${flake.left}%`,
            width: flake.size,
            height: flake.size,
            opacity: flake.opacity,
            animationDuration: `${flake.duration}s`,
            animationDelay: `${flake.delay}s`,
          }}
        />
      ))}
    </div>
  );
}
