/**
 * Pause vom Weihnachtsschmuck: Am 25.12.2026 laeuft von 12 bis 24 Uhr die
 * Sendung ohne Weihnachtsmusik. Solange sind Lichterkette und Muetze weg und
 * kommen um Mitternacht von allein wieder.
 *
 * Senderzeit ist im Dezember UTC+1, 12 Uhr also 11 Uhr UTC.
 */
const BREAK_START = Date.UTC(2026, 11, 25, 11, 0);
const BREAK_END = Date.UTC(2026, 11, 25, 23, 0);

/** Ob der Weihnachtsschmuck gerade Pause hat. */
export function isChristmasDecorPaused(now: number = Date.now()): boolean {
  return now >= BREAK_START && now < BREAK_END;
}
