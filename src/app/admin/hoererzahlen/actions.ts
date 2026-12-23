"use server";

import { revalidatePath } from "next/cache";
import { ObjectId } from "mongodb";
import { z } from "zod";

import { listeningMonths } from "@/db/collections";
import { assertCan, AuthorizationError } from "@/lib/session";
import { monthLabel } from "@/lib/listening-stats";
import { normalizeMonthInput, normalizeDayInput } from "@/lib/listening-input";
import type { EntityFormState } from "@/components/admin/entity-types";

/**
 * Hörstunden und Hörer pro Monat für /ueber-uns und /presse.
 *
 * Wie jede Admin-Action autorisiert sie sich selbst: Eine Server Action ist ein
 * POST, den man auch ohne unser Formular abschicken kann. Gepflegt wird von der
 * Redaktion, also mit demselben Recht wie die Zeitleiste.
 */

const schema = z.object({
  month: z.string().trim().min(1, "Bitte den Monat eintragen."),
  hours: z.coerce.number({ message: "Hörstunden als Zahl eintragen." }).int("Hörstunden ohne Komma eintragen.").min(0).max(1_000_000),
  listeners: z.coerce.number({ message: "Hörer als Zahl eintragen." }).int("Hörer ohne Komma eintragen.").min(0).max(10_000_000),
  until: z.string().trim().max(20).optional(),
});

function revalidate() {
  revalidatePath("/admin/hoererzahlen");
  revalidatePath("/ueber-uns");
  revalidatePath("/presse");
}

export async function saveListeningMonth(
  _prev: EntityFormState,
  formData: FormData,
): Promise<EntityFormState> {
  try {
    await assertCan("timeline", ["update"]);
  } catch (error) {
    if (error instanceof AuthorizationError) return { status: "error", message: error.message };
    throw error;
  }

  const parsed = schema.safeParse({
    month: formData.get("month"),
    hours: String(formData.get("hours") ?? "").replace(/\./g, "").trim() || undefined,
    listeners: String(formData.get("listeners") ?? "").replace(/\./g, "").trim() || undefined,
    until: formData.get("until") ?? "",
  });
  if (!parsed.success) {
    return { status: "error", message: parsed.error.issues[0]?.message ?? "Eingaben prüfen." };
  }

  const month = normalizeMonthInput(parsed.data.month);
  if (!month) return { status: "error", message: "Den Monat bitte als JJJJ-MM eintragen, zum Beispiel 2027-01." };

  let until: string | null = null;
  if (parsed.data.until) {
    until = normalizeDayInput(parsed.data.until);
    if (!until) return { status: "error", message: "„Stand vom“ bitte als Datum eintragen, zum Beispiel 31.01.2027." };
    if (!until.startsWith(`${month}-`)) {
      return { status: "error", message: "„Stand vom“ muss in diesem Monat liegen. Für einen abgeschlossenen Monat das Feld leer lassen." };
    }
  }

  const id = String(formData.get("id") ?? "").trim();
  const now = new Date();
  const doc = { month, hours: parsed.data.hours, listeners: parsed.data.listeners, until, updatedAt: now };

  try {
    if (id && ObjectId.isValid(id)) {
      await listeningMonths().updateOne({ _id: new ObjectId(id) }, { $set: doc });
    } else {
      await listeningMonths().insertOne({ ...doc, createdAt: now });
    }
    /* Laufen kann nur der jüngste Monat. Kommt ein neuer dazu, gelten die
       älteren als abgeschlossen und verlieren ihren „Stand vom“. */
    await listeningMonths().updateMany({ month: { $lt: month }, until: { $ne: null } }, { $set: { until: null, updatedAt: now } });
  } catch (error) {
    if (error instanceof Error && error.message.includes("E11000")) {
      return { status: "error", message: `Für ${monthLabel({ month }, { running: false })} gibt es schon Werte. Bitte den vorhandenen Eintrag bearbeiten.` };
    }
    console.error("[admin] saveListeningMonth failed", error);
    return { status: "error", message: "Speichern fehlgeschlagen." };
  }

  revalidate();
  return { status: "success", message: `${monthLabel({ month, until })} gespeichert.` };
}

export async function deleteListeningMonth(
  _prev: EntityFormState,
  formData: FormData,
): Promise<EntityFormState> {
  try {
    await assertCan("timeline", ["delete"]);
  } catch (error) {
    if (error instanceof AuthorizationError) return { status: "error", message: error.message };
    throw error;
  }

  const id = String(formData.get("id") ?? "");
  if (!ObjectId.isValid(id)) return { status: "error", message: "Unbekannter Eintrag." };

  await listeningMonths().deleteOne({ _id: new ObjectId(id) });

  revalidate();
  return { status: "success", message: "Monat gelöscht." };
}
