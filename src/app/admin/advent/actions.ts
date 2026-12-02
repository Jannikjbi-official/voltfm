"use server";

import { revalidatePath } from "next/cache";
import { ObjectId } from "mongodb";
import { z } from "zod";

import { adventDoors } from "@/db/collections";
import { assertAdmin, assertCan, AuthorizationError } from "@/lib/session";
import {
  ADVENT_DOORS,
  ADVENT_LINK_LABEL_MAX,
  ADVENT_TEXT_MAX,
  ADVENT_TITLE_MAX,
  isAdventHref,
} from "@/lib/advent";
import type { EntityFormState } from "@/components/admin/entity-types";

const schema = z.object({
  day: z.coerce
    .number({ message: "Welche Tür?" })
    .int()
    .min(1, "Türen gibt es von 1 bis 24.")
    .max(ADVENT_DOORS, "Türen gibt es von 1 bis 24."),
  title: z.string().trim().min(2, "Der Titel ist zu kurz.").max(ADVENT_TITLE_MAX, "Der Titel ist zu lang."),
  text: z.string().trim().min(2, "Hinter die Tür gehört ein Text.").max(ADVENT_TEXT_MAX, "Der Text ist zu lang."),
  href: z
    .string()
    .trim()
    .max(300)
    .refine((value) => !value || isAdventHref(value), "Link: eine eigene Seite wie /charts oder eine https-Adresse."),
  linkLabel: z.string().trim().max(ADVENT_LINK_LABEL_MAX, "Die Linkbeschriftung ist zu lang."),
});

/** Den Kalender pflegt, wer Artikel bearbeiten darf — geprueft auf dem Server. */
async function authorize(): Promise<EntityFormState | null> {
  try {
    await assertAdmin();
    await assertCan("article", ["update"]);
    return null;
  } catch (error) {
    if (error instanceof AuthorizationError) return { status: "error", message: error.message };
    throw error;
  }
}

function revalidate() {
  revalidatePath("/admin/advent");
  revalidatePath("/advent");
}

export async function saveAdventDoor(_prev: EntityFormState, formData: FormData): Promise<EntityFormState> {
  const denied = await authorize();
  if (denied) return denied;

  const parsed = schema.safeParse({
    day: formData.get("day"),
    title: formData.get("title") ?? "",
    text: formData.get("text") ?? "",
    href: formData.get("href") ?? "",
    linkLabel: formData.get("linkLabel") ?? "",
  });
  if (!parsed.success) {
    return { status: "error", message: parsed.error.issues[0]?.message ?? "Eingaben prüfen." };
  }
  const data = parsed.data;
  const now = new Date();
  /* Ohne Link fallen Link und Beschriftung ganz weg, statt als null stehen zu bleiben. */
  const link = data.href ? { href: data.href, ...(data.linkLabel ? { linkLabel: data.linkLabel } : {}) } : {};
  const doc = { day: data.day, title: data.title, text: data.text, ...link, updatedAt: now };
  const unset = { ...(data.href ? {} : { href: "" as const }), ...(data.linkLabel && data.href ? {} : { linkLabel: "" as const }) };

  const id = String(formData.get("id") ?? "").trim();
  try {
    if (id) {
      if (!ObjectId.isValid(id)) return { status: "error", message: "Unbekannte Tür." };
      const result = await adventDoors().updateOne(
        { _id: new ObjectId(id) },
        { $set: doc, ...(Object.keys(unset).length ? { $unset: unset } : {}) },
      );
      if (!result.matchedCount) return { status: "error", message: "Unbekannte Tür." };
    } else {
      await adventDoors().insertOne({ ...doc, createdAt: now });
    }
  } catch (error) {
    if ((error as { code?: number }).code === 11000) {
      return { status: "error", message: `Tür ${data.day} gibt es schon. Bearbeite sie in der Liste.` };
    }
    console.error("[admin] saveAdventDoor failed", error);
    return { status: "error", message: "Speichern fehlgeschlagen." };
  }

  revalidate();
  return { status: "success", message: `Tür ${data.day} gespeichert.` };
}

export async function deleteAdventDoor(_prev: EntityFormState, formData: FormData): Promise<EntityFormState> {
  const denied = await authorize();
  if (denied) return denied;

  const id = String(formData.get("id") ?? "");
  if (!ObjectId.isValid(id)) return { status: "error", message: "Unbekannte Tür." };
  await adventDoors().deleteOne({ _id: new ObjectId(id) });

  revalidate();
  return { status: "success", message: "Tür gelöscht. Dahinter steht jetzt wieder der Startbestand." };
}
