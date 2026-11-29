/** Regeln fuer Hoerer-Gruesse — geteilt von Formular und Server Action. */
export const GREETING_TEXT_MIN = 3;
export const GREETING_TEXT_MAX = 140;
export const GREETING_NAME_MAX = 32;
/** So viele Gruesse darf ein Konto gleichzeitig in der Warteschlange haben. */
export const GREETING_PENDING_MAX = 3;
/** Mindestabstand zwischen zwei Gruessen eines Kontos. */
export const GREETING_COOLDOWN_MS = 10 * 60 * 1000;
/** So lange laeuft ein freigegebener Gruss auf der Startseite. */
export const GREETING_TICKER_DAYS = 14;

/** Links haben in einem Gruss nichts verloren — das ist fast immer Werbung. */
export function containsLink(text: string): boolean {
  return /(https?:\/\/|www\.|discord\.gg|\b[a-z0-9-]+\.(com|de|net|org|xyz|gg|io|tv|me)\b)/i.test(text);
}
