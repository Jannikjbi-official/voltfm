"use server";

import { revalidatePath } from "next/cache";
import { ObjectId } from "mongodb";

import { greetings } from "@/db/collections";
import { assertAdmin, assertCan, AuthorizationError } from "@/lib/session";
import type { SessionUser } from "@/lib/auth";

/** Freigeben darf nur, wer moderieren darf — geprueft auf dem Server. */
async function moderator(): Promise<SessionUser | null> {
  try {
    await assertAdmin();
    return await assertCan("greeting", ["moderate"]);
  } catch (error) {
    if (error instanceof AuthorizationError) return null;
    throw error;
  }
}

function revalidate() {
  revalidatePath("/admin/gruesse");
  revalidatePath("/gruesse");
  revalidatePath("/");
}

async function setStatus(formData: FormData, status: "approved" | "rejected"): Promise<void> {
  const user = await moderator();
  const id = String(formData.get("id") ?? "");
  if (!user || !ObjectId.isValid(id)) return;
  const extra = user as SessionUser & { username?: string | null };
  await greetings().updateOne(
    { _id: new ObjectId(id) },
    { $set: { status, reviewedAt: new Date(), reviewedBy: user.name || extra.username || user.id } },
  );
  revalidate();
}

export async function approveGreeting(formData: FormData): Promise<void> {
  await setStatus(formData, "approved");
}

export async function rejectGreeting(formData: FormData): Promise<void> {
  await setStatus(formData, "rejected");
}

export async function deleteGreeting(formData: FormData): Promise<void> {
  const user = await moderator();
  const id = String(formData.get("id") ?? "");
  if (!user || !ObjectId.isValid(id)) return;
  await greetings().deleteOne({ _id: new ObjectId(id) });
  revalidate();
}
