import "server-only";
import { greetings } from "@/db/collections";
import { GREETING_TICKER_DAYS } from "@/lib/greetings";
import type { Greeting } from "@/types/content";
import { serializeAll, type Plain } from "./serialize";

/** Oeffentlich nur Text, Name und Zeit — nie die Konto-Kennung. */
export type PublicGreeting = Pick<Plain<Greeting>, "id" | "text" | "name" | "createdAt">;

const PUBLIC_FIELDS = { text: 1, name: 1, createdAt: 1 } as const;

async function read(filter: Record<string, unknown>, limit: number): Promise<PublicGreeting[]> {
  try {
    const docs = await greetings()
      .find({ status: "approved", ...filter }, { projection: PUBLIC_FIELDS })
      .sort({ createdAt: -1 })
      .limit(limit)
      .toArray();
    return serializeAll(docs) as PublicGreeting[];
  } catch (error) {
    console.error("[gruesse] nicht lesbar", error);
    return [];
  }
}

/** Freigegebene Gruesse fuer /gruesse, neueste zuerst. */
export function listApprovedGreetings(limit = 40): Promise<PublicGreeting[]> {
  return read({}, limit);
}

/** Fuer das Laufband: nur die letzten Tage, damit es nicht ewig dasselbe zeigt. */
export function listTickerGreetings(limit = 12): Promise<PublicGreeting[]> {
  const since = new Date(Date.now() - GREETING_TICKER_DAYS * 24 * 60 * 60 * 1000);
  return read({ createdAt: { $gte: since } }, limit);
}
