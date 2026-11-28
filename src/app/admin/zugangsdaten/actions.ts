"use server";

import { revalidatePath } from "next/cache";
import { ObjectId } from "mongodb";
import { z } from "zod";

import { credentials } from "@/db/collections";
import { assertAdmin, assertCan, AuthorizationError, rolesOf } from "@/lib/session";
import type { SessionUser } from "@/lib/auth";
import { decryptSecret, encryptSecret, VaultKeyError } from "@/lib/vault";
import { isVaultLevel, rolesSeeLevel } from "@/lib/vault-levels";
import type { EntityFormState } from "@/components/admin/entity-types";

const schema = z.object({
  title: z.string().trim().min(2, "Der Name ist zu kurz.").max(80),
  username: z.string().trim().max(200).optional(),
  url: z
    .string()
    .trim()
    .max(500)
    .refine((value) => !value || /^https?:\/\//.test(value), "Die Adresse muss mit https:// beginnen.")
    .optional(),
  secret: z.string().max(4000).optional(),
  notes: z.string().trim().max(4000).optional(),
  level: z.string().refine(isVaultLevel, "Unbekannte Sichtbarkeit."),
});

/** Admin-Zugang und die konkrete Faehigkeit — beides auf dem Server. */
async function authorize(action: "read" | "manage"): Promise<SessionUser | EntityFormState> {
  try {
    await assertAdmin();
    return await assertCan("vault", [action]);
  } catch (error) {
    if (error instanceof AuthorizationError) return { status: "error", message: error.message };
    throw error;
  }
}

function isUser(value: SessionUser | EntityFormState): value is SessionUser {
  return "id" in value;
}

function nameOf(user: SessionUser): string {
  const extra = user as SessionUser & { username?: string | null };
  return user.name || extra.username || user.email || user.id;
}

export async function saveCredential(_prev: EntityFormState, formData: FormData): Promise<EntityFormState> {
  const user = await authorize("manage");
  if (!isUser(user)) return user;

  const parsed = schema.safeParse({
    title: formData.get("title"),
    username: formData.get("username") ?? "",
    url: formData.get("url") ?? "",
    secret: formData.get("secret") ?? "",
    notes: formData.get("notes") ?? "",
    level: formData.get("level"),
  });
  if (!parsed.success) {
    return { status: "error", message: parsed.error.issues[0]?.message ?? "Eingaben prüfen." };
  }
  const data = parsed.data;
  const roles = rolesOf(user);

  /* Niemand stellt einen Zugang so ein, dass er ihn selbst nicht mehr sieht.
     Die Auswahl im Formular zeigt das schon nicht an — gilt aber erst hier. */
  if (!rolesSeeLevel(roles, data.level)) {
    return { status: "error", message: "Diese Sichtbarkeit liegt über deiner Rolle." };
  }

  const id = String(formData.get("id") ?? "").trim();
  const now = new Date();
  const who = nameOf(user);

  try {
    const base = {
      title: data.title,
      username: data.username || undefined,
      url: data.url || undefined,
      notes: data.notes ? encryptSecret(data.notes) : undefined,
      level: data.level,
      updatedBy: who,
      updatedAt: now,
    };

    if (id) {
      if (!ObjectId.isValid(id)) return { status: "error", message: "Unbekannter Eintrag." };
      const existing = await credentials().findOne({ _id: new ObjectId(id) }, { projection: { level: 1 } });
      // Wer einen Eintrag nicht sehen darf, darf ihn auch nicht aendern.
      if (!existing || !rolesSeeLevel(roles, existing.level)) {
        return { status: "error", message: "Unbekannter Eintrag." };
      }
      const set = data.secret ? { ...base, secret: encryptSecret(data.secret) } : base;
      // Leere Notiz heisst: unveraendert — entfernt wird sie nur ausdruecklich.
      const withoutNotes = { ...set };
      delete withoutNotes.notes;
      const clearNotes = formData.get("clearNotes") === "on";
      await credentials().updateOne(
        { _id: new ObjectId(id) },
        data.notes
          ? { $set: set }
          : clearNotes
            ? { $set: withoutNotes, $unset: { notes: "" } }
            : { $set: withoutNotes },
      );
    } else {
      if (!data.secret) return { status: "error", message: "Das Passwort fehlt." };
      await credentials().insertOne({
        ...base,
        secret: encryptSecret(data.secret),
        createdBy: who,
        createdAt: now,
      });
    }
  } catch (error) {
    if (error instanceof VaultKeyError) return { status: "error", message: error.message };
    console.error("[admin] saveCredential failed", error);
    return { status: "error", message: "Speichern fehlgeschlagen." };
  }

  revalidatePath("/admin/zugangsdaten");
  return { status: "success", message: `„${data.title}“ gespeichert.` };
}

export async function deleteCredential(_prev: EntityFormState, formData: FormData): Promise<EntityFormState> {
  const user = await authorize("manage");
  if (!isUser(user)) return user;

  const id = String(formData.get("id") ?? "");
  if (!ObjectId.isValid(id)) return { status: "error", message: "Unbekannter Eintrag." };

  const existing = await credentials().findOne({ _id: new ObjectId(id) }, { projection: { level: 1 } });
  if (!existing || !rolesSeeLevel(rolesOf(user), existing.level)) {
    return { status: "error", message: "Unbekannter Eintrag." };
  }
  await credentials().deleteOne({ _id: new ObjectId(id) });

  revalidatePath("/admin/zugangsdaten");
  return { status: "success", message: "Zugang gelöscht." };
}

export type RevealResult =
  | { status: "ok"; secret: string; notes?: string }
  | { status: "error"; message: string };

/**
 * Passwort und Notiz eines Zugangs im Klartext — nur auf Knopfdruck, nur fuer
 * Berechtigte. Wer zuletzt nachgesehen hat, steht danach am Eintrag.
 */
export async function revealCredential(id: string): Promise<RevealResult> {
  const user = await authorize("read");
  if (!isUser(user)) return { status: "error", message: user.message ?? "Keine Berechtigung." };
  if (typeof id !== "string" || !ObjectId.isValid(id)) return { status: "error", message: "Unbekannter Eintrag." };

  const entry = await credentials().findOne({ _id: new ObjectId(id) });
  if (!entry || !rolesSeeLevel(rolesOf(user), entry.level)) {
    return { status: "error", message: "Unbekannter Eintrag." };
  }

  try {
    const secret = decryptSecret(entry.secret);
    const notes = entry.notes ? decryptSecret(entry.notes) : undefined;
    await credentials().updateOne(
      { _id: entry._id },
      { $set: { lastViewedBy: nameOf(user), lastViewedAt: new Date() } },
    );
    revalidatePath("/admin/zugangsdaten");
    return { status: "ok", secret, notes };
  } catch (error) {
    if (error instanceof VaultKeyError) return { status: "error", message: error.message };
    console.error("[admin] revealCredential failed", error);
    return {
      status: "error",
      message: "Entschlüsseln fehlgeschlagen. Wurde VOLTFM_VAULT_KEY geändert?",
    };
  }
}
