"use server";

import { revalidatePath } from "next/cache";
import { ObjectId } from "mongodb";
import { z } from "zod";

import { adventItems } from "@/db/collections";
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
  /* Leer: Der Inhalt wandert und landet bei jedem hinter einer anderen Tuer. */
  day: z
    .union([z.literal(""), z.coerce.number().int().min(1, "Türen gibt es von 1 bis 24.").max(ADVENT_DOORS, "Türen gibt es von 1 bis 24.")])
    .optional(),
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

export async function saveAdventItem(_prev: EntityFormState, formData: FormData): Promise<EntityFormState> {
  const denied = await authorize();
  if (denied) return denied;

  const parsed = schema.safeParse({
    day: String(formData.get("day") ?? "").trim(),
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
  const day = typeof data.day === "number" ? data.day : undefined;
  const doc = { title: data.title, text: data.text, ...link, ...(day ? { day } : {}), updatedAt: now };
  const unset = {
    ...(data.href ? {} : { href: "" as const }),
    ...(data.linkLabel && data.href ? {} : { linkLabel: "" as const }),
    ...(day ? {} : { day: "" as const }),
  };

  const id = String(formData.get("id") ?? "").trim();
  try {
    if (id) {
      if (!ObjectId.isValid(id)) return { status: "error", message: "Unbekannter Eintrag." };
      const result = await adventItems().updateOne(
        { _id: new ObjectId(id) },
        { $set: doc, ...(Object.keys(unset).length ? { $unset: unset } : {}) },
      );
      if (!result.matchedCount) return { status: "error", message: "Unbekannter Eintrag." };
    } else {
      await adventItems().insertOne({ ...doc, createdAt: now });
    }
  } catch (error) {
    console.error("[admin] saveAdventItem failed", error);
    return { status: "error", message: "Speichern fehlgeschlagen." };
  }

  revalidate();
  return { status: "success", message: `„${data.title}“ gespeichert.` };
}

export async function deleteAdventItem(_prev: EntityFormState, formData: FormData): Promise<EntityFormState> {
  const denied = await authorize();
  if (denied) return denied;

  const id = String(formData.get("id") ?? "");
  if (!ObjectId.isValid(id)) return { status: "error", message: "Unbekannter Eintrag." };
  await adventItems().deleteOne({ _id: new ObjectId(id) });

  revalidate();
  return { status: "success", message: "Eintrag gelöscht." };
}
