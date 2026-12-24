"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { ObjectId } from "mongodb";
import { z } from "zod";

import { greetings } from "@/db/collections";
import { getCurrentUser } from "@/lib/session";
import { removeGreetingMessage } from "@/services/discord/greetings";
import { getFeaturedShow } from "@/services/content/featured-show";
import {
  GREETING_COOLDOWN_MS,
  GREETING_NAME_MAX,
  GREETING_PENDING_MAX,
  GREETING_TEXT_MAX,
  GREETING_TEXT_MIN,
  containsLink,
} from "@/lib/greetings";

export type GreetingFormState = { status: "idle" | "error" | "success"; message?: string };

const schema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Dein Name ist zu kurz.")
    .max(GREETING_NAME_MAX, `Der Name darf höchstens ${GREETING_NAME_MAX} Zeichen haben.`),
  text: z
    .string()
    .trim()
    .min(GREETING_TEXT_MIN, "Der Gruß ist zu kurz.")
    .max(GREETING_TEXT_MAX, `Ein Gruß darf höchstens ${GREETING_TEXT_MAX} Zeichen haben.`),
});

/** Zeilenumbrueche und doppelte Leerzeichen raus — das Laufband ist eine Zeile. */
function oneLine(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

/**
 * Einen Gruss einschicken. Nur mit Konto, damit jemand dafuer geradesteht und
 * Missbrauch sich einem Konto zuordnen laesst. Oeffentlich wird er erst nach
 * Freigabe im Admin.
 */
export async function submitGreeting(_prev: GreetingFormState, formData: FormData): Promise<GreetingFormState> {
  const user = await getCurrentUser();
  if (!user) return { status: "error", message: "Melde dich bitte zuerst an." };

  const parsed = schema.safeParse({
    name: oneLine(String(formData.get("name") ?? "")),
    text: oneLine(String(formData.get("text") ?? "")),
  });
  if (!parsed.success) {
    return { status: "error", message: parsed.error.issues[0]?.message ?? "Eingaben prüfen." };
  }
  if (containsLink(parsed.data.text) || containsLink(parsed.data.name)) {
    return { status: "error", message: "Links gehen in einem Gruß leider nicht." };
  }

  try {
    const [pending, latest] = await Promise.all([
      greetings().countDocuments({ userId: user.id, status: "pending" }),
      greetings().findOne({ userId: user.id }, { sort: { createdAt: -1 }, projection: { createdAt: 1 } }),
    ]);
    if (pending >= GREETING_PENDING_MAX) {
      return {
        status: "error",
        message: "Du hast schon ein paar Grüße in der Warteschlange. Sobald wir sie angesehen haben, geht wieder einer.",
      };
    }
    if (latest && Date.now() - latest.createdAt.getTime() < GREETING_COOLDOWN_MS) {
      return { status: "error", message: "Nicht so schnell. In ein paar Minuten geht der nächste Gruß." };
    }

    /* „In der Sendung vorlesen“ gilt nur für die Sendung, die gerade läuft oder
       als Nächstes kommt. Ein alter oder erfundener Slug wird still ignoriert. */
    const wanted = String(formData.get("sendung") ?? "").trim();
    const show = wanted ? await getFeaturedShow() : null;
    const forShow = show && show.slug === wanted ? { forShow: show.slug, forShowTitle: show.title } : {};

    await greetings().insertOne({
      text: parsed.data.text,
      name: parsed.data.name,
      userId: user.id,
      status: "pending",
      createdAt: new Date(),
      ...forShow,
    });
  } catch (error) {
    console.error("[gruesse] Speichern fehlgeschlagen", error);
    return { status: "error", message: "Das hat nicht geklappt. Versuch es gleich noch einmal." };
  }

  revalidatePath("/gruesse");
  revalidatePath("/admin/gruesse");
  revalidatePath("/admin/sendungspult");
  return {
    status: "success",
    message: formData.get("sendung")
      ? "Danke. Wir schauen kurz drüber, dann steht dein Gruß auf der Seite und liegt fürs Vorlesen in der Sendung bereit."
      : "Danke. Wir schauen kurz drüber, dann steht dein Gruß auf der Seite.",
  };
}

/** Den eigenen Gruss zurueckziehen — egal, ob er schon freigegeben ist. */
export async function deleteOwnGreeting(formData: FormData): Promise<void> {
  const user = await getCurrentUser();
  const id = String(formData.get("id") ?? "");
  if (!user || !ObjectId.isValid(id)) return;

  const deleted = await greetings().findOneAndDelete({ _id: new ObjectId(id), userId: user.id });
  if (deleted) {
    after(() => removeGreetingMessage(deleted.discordMessageId));
    revalidatePath("/gruesse");
    revalidatePath("/");
    revalidatePath("/admin/gruesse");
  }
}
