"use server";

import { revalidatePath } from "next/cache";
import { ObjectId } from "mongodb";
import { z } from "zod";

import { articleTemplates } from "@/db/collections";
import { assertAdmin, assertCan, AuthorizationError } from "@/lib/session";
import type { EntityFormState } from "@/components/admin/entity-types";

const schema = z.object({
  name: z.string().trim().min(2, "Der Name ist zu kurz.").max(60),
  description: z.string().trim().max(160).optional(),
  title: z.string().trim().max(160).optional(),
  excerpt: z.string().trim().max(300).optional(),
  content: z.string().max(20000).optional(),
  categorySlug: z.string().trim().max(60).optional(),
  tags: z.string().trim().max(300).optional(),
  order: z.coerce.number().int().min(0).max(999).optional(),
});

/** Vorlagen pflegt, wer Artikel bearbeiten darf — geprueft auf dem Server. */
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

export async function saveTemplate(_prev: EntityFormState, formData: FormData): Promise<EntityFormState> {
  const denied = await authorize();
  if (denied) return denied;

  const parsed = schema.safeParse({
    name: formData.get("name"),
    description: formData.get("description") ?? "",
    title: formData.get("title") ?? "",
    excerpt: formData.get("excerpt") ?? "",
    content: formData.get("content") ?? "",
    categorySlug: formData.get("categorySlug") ?? "",
    tags: formData.get("tags") ?? "",
    order: formData.get("order") || undefined,
  });
  if (!parsed.success) {
    return { status: "error", message: parsed.error.issues[0]?.message ?? "Eingaben prüfen." };
  }
  const data = parsed.data;
  const now = new Date();
  const doc = {
    name: data.name,
    description: data.description || undefined,
    title: data.title ?? "",
    excerpt: data.excerpt ?? "",
    content: data.content ?? "",
    categorySlug: data.categorySlug || undefined,
    tags: (data.tags ?? "")
      .split(",")
      .map((tag) => tag.trim())
      .filter(Boolean)
      .slice(0, 12),
    order: data.order ?? 99,
    updatedAt: now,
  };

  const id = String(formData.get("id") ?? "").trim();
  try {
    if (id) {
      if (!ObjectId.isValid(id)) return { status: "error", message: "Unbekannte Vorlage." };
      const result = await articleTemplates().updateOne({ _id: new ObjectId(id) }, { $set: doc });
      if (!result.matchedCount) return { status: "error", message: "Unbekannte Vorlage." };
    } else {
      await articleTemplates().insertOne({ ...doc, createdAt: now });
    }
  } catch (error) {
    console.error("[admin] saveTemplate failed", error);
    return { status: "error", message: "Speichern fehlgeschlagen." };
  }

  revalidatePath("/admin/news/vorlagen");
  revalidatePath("/admin/news/new");
  return { status: "success", message: `Vorlage „${data.name}“ gespeichert.` };
}

export async function deleteTemplate(_prev: EntityFormState, formData: FormData): Promise<EntityFormState> {
  const denied = await authorize();
  if (denied) return denied;

  const id = String(formData.get("id") ?? "");
  if (!ObjectId.isValid(id)) return { status: "error", message: "Unbekannte Vorlage." };
  await articleTemplates().deleteOne({ _id: new ObjectId(id) });

  revalidatePath("/admin/news/vorlagen");
  revalidatePath("/admin/news/new");
  return { status: "success", message: "Vorlage gelöscht." };
}
