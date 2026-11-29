import Link from "next/link";
import { listTickerGreetings } from "@/services/content/greetings";

/**
 * Hoerer-Gruesse als Laufband unter der Buehne: ein schmales Display wie die
 * Titelzeile. Ohne frische Gruesse steht dort nur die Einladung, einen zu
 * schicken. Fuer Screenreader gibt es die Gruesse als normale Liste, das
 * Laufband selbst ist nur Schmuck.
 */
export async function GreetingsTicker() {
  const items = await listTickerGreetings();

  const row = (
    <div className="flex shrink-0 items-center">
      {items.map((greeting) => (
        <span key={greeting.id} className="flex items-center whitespace-nowrap">
          <span className="px-5 text-[0.95rem] text-display-foreground">{greeting.text}</span>
          <span className="font-dot text-sm text-volt">{greeting.name}</span>
          <span aria-hidden="true" className="px-5 font-dot text-display-muted">
            +++
          </span>
        </span>
      ))}
    </div>
  );

  return (
    <div className="display-panel flex items-stretch overflow-hidden rounded-[var(--radius)]">
      <Link
        href="/gruesse"
        className="flex shrink-0 items-center gap-2 border-r border-white/10 px-4 py-3 font-meta text-display-muted transition-colors hover:text-volt"
      >
        <span className="led" aria-hidden="true" />
        grüße
      </Link>

      {items.length === 0 ? (
        <Link href="/gruesse" className="flex min-w-0 items-center px-4 text-[0.95rem] text-display-foreground hover:text-volt">
          <span className="truncate sm:hidden">Schick einen Gruß</span>
          <span className="hidden truncate sm:inline">Grüß alle, die gerade mithören. Hier geht&apos;s lang.</span>
        </Link>
      ) : (
        <>
          <ul className="sr-only">
            {items.map((greeting) => (
              <li key={greeting.id}>
                {greeting.name}: {greeting.text}
              </li>
            ))}
          </ul>
          <div aria-hidden="true" className="relative min-w-0 flex-1 overflow-hidden py-3">
            <div
              className="flex w-max animate-[vfm-marquee_var(--ticker-duration)_linear_infinite] motion-reduce:animate-none"
              style={{ "--ticker-duration": `${Math.max(30, items.length * 12)}s` } as React.CSSProperties}
            >
              {row}
              {row}
            </div>
          </div>
          <Link
            href="/gruesse"
            className="hidden shrink-0 items-center border-l border-white/10 px-4 text-sm font-semibold text-volt hover:underline sm:flex"
          >
            Selbst grüßen
          </Link>
        </>
      )}
    </div>
  );
}
