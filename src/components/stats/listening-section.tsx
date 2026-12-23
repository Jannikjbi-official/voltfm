import { SectionHeader } from "@/components/common/section-header";
import { ListeningChart } from "@/components/stats/listening-chart";
import {
  formatRoughTotal,
  formatStat,
  isRunning,
  monthLabel,
  statsAsOf,
  summarizeListening,
  type ListeningMonth,
} from "@/lib/listening-stats";

/**
 * „Wer zuhört“: Eckdaten, Verlauf seit dem Start und alle Werte als Tabelle.
 * Die Werte pflegt das Team im Admin unter „Hörerzahlen“.
 */
export function ListeningSection({ months }: { months: ListeningMonth[] }) {
  const s = summarizeListening(months);
  if (!s) return null;

  const start = monthLabel(s.first, { running: false });
  const growth = s.hoursLastYear > 0 ? s.hoursThisYear / s.hoursLastYear : null;
  const running = isRunning(months[months.length - 1]);
  const quiet2023 = months.some((m) => m.month === "2023-06" && m.hours < 10);

  const tiles = [
    { label: `Hörstunden seit ${start}`, value: formatRoughTotal(s.totalHours) },
    { label: `Hörstunden ${s.year}`, value: formatStat(s.hoursThisYear) },
    { label: `Rekordmonat: ${monthLabel(s.recordHours, { running: false })}`, value: `${formatStat(s.recordHours.hours)} h` },
    { label: `Meiste Hörer: ${monthLabel(s.recordListeners, { running: false })}`, value: formatStat(s.recordListeners.listeners) },
  ];

  return (
    <section className="shell pt-12 sm:pt-16" aria-labelledby="wer-zuhoert">
      <SectionHeader
        id="wer-zuhoert"
        title="Wer zuhört"
        description={
          growth && growth >= 1.5
            ? `Seit dem Start im ${start}, Monat für Monat. ${s.year} kamen ${growth >= 1.9 ? "fast doppelt so viele" : "deutlich mehr"} Hörstunden zusammen wie ${s.year - 1}.`
            : `Seit dem Start im ${start}, Monat für Monat.`
        }
      />

      <div className="display-panel display-dots flex flex-col gap-6 rounded-[var(--radius)] p-4 sm:p-6">
        <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-[3px] bg-white/10 lg:grid-cols-4">
          {tiles.map((tile) => (
            <div key={tile.label} className="flex min-w-0 flex-col-reverse justify-end gap-2 bg-display p-4">
              <dt className="font-meta text-display-muted">{tile.label}</dt>
              <dd className="font-dot text-xl leading-none break-words text-volt sm:text-3xl">{tile.value}</dd>
            </div>
          ))}
        </dl>

        <ListeningChart months={months} />

        <p className="font-meta text-display-muted">
          Quelle: laut.fm-Statistik der Station, Stand {statsAsOf(months)}, Werte gerundet.
          {quiet2023 && " Von Mai bis Oktober 2023 lief auf der Station fast nichts."}
          {running && " Der laufende Monat ist heller und noch nicht vollständig."}
        </p>

        <details className="group rounded-[3px] border border-white/10">
          <summary className="cursor-pointer px-4 py-3 font-meta text-display-foreground marker:text-volt">
            Alle Werte als Tabelle
          </summary>
          <div className="max-h-96 overflow-auto px-4 pb-4">
            <table className="w-full text-left text-sm text-display-foreground">
              <caption className="sr-only">Hörstunden und Hörer pro Monat</caption>
              <thead className="sticky top-0 bg-display font-meta text-display-muted">
                <tr>
                  <th scope="col" className="py-2 font-normal">Monat</th>
                  <th scope="col" className="py-2 text-right font-normal">Hörstunden</th>
                  <th scope="col" className="py-2 text-right font-normal">Hörer</th>
                </tr>
              </thead>
              <tbody className="tabular-nums">
                {[...months].reverse().map((row) => (
                  <tr key={row.month} className="border-t border-white/5">
                    <th scope="row" className="py-1.5 font-normal">{monthLabel(row)}</th>
                    <td className="py-1.5 text-right">{formatStat(row.hours)}</td>
                    <td className="py-1.5 text-right">{formatStat(row.listeners)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      </div>
    </section>
  );
}
