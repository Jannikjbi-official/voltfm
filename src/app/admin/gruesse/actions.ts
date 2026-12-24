"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { ObjectId } from "mongodb";

import { greetings } from "@/db/collections";
import { assertAdmin, assertCan, AuthorizationError } from "@/lib/session";
import type { SessionUser } from "@/lib/auth";
import { postDueGreetings, removeGreetingMessage } from "@/services/discord/greetings";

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
  revalidatePath("/admin/sendungspult");
  revalidatePath("/gruesse");
  revalidatePath("/");
}

async function setStatus(formData: FormData, status: "approved" | "rejected"): Promise<void> {
  const user = await moderator();
  const id = String(formData.get("id") ?? "");
  if (!user || !ObjectId.isValid(id)) return;
  const extra = user as SessionUser & { username?: string | null };
  const before = await greetings().findOneAndUpdate(
    { _id: new ObjectId(id) },
    {
      $set: { status, reviewedAt: new Date(), reviewedBy: user.name || extra.username || user.id },
      // Abgelehnt: Die Nachricht im Discord geht weg, ein spaeteres Freigeben schickt sie neu.
      ...(status === "rejected" ? { $unset: { discordPostedAt: "", discordMessageId: "" } } : {}),
    },
    { returnDocument: "before" },
  );
  after(() =>
    status === "approved" ? postDueGreetings({ force: true }) : removeGreetingMessage(before?.discordMessageId),
  );
  revalidate();
}

export async function approveGreeting(formData: FormData): Promise<void> {
  await setStatus(formData, "approved");
}

export async function rejectGreeting(formData: FormData): Promise<void> {
  await setStatus(formData, "rejected");
}

/** Im Sendungspult: vorgelesen abhaken oder wieder öffnen. */
export async function toggleGreetingRead(formData: FormData): Promise<void> {
  const user = await moderator();
  const id = String(formData.get("id") ?? "");
  if (!user || !ObjectId.isValid(id)) return;
  const read = formData.get("read") === "1";
  await greetings().updateOne({ _id: new ObjectId(id) }, { $set: { readOnAirAt: read ? new Date() : null } });
  revalidatePath("/admin/sendungspult");
  revalidatePath("/admin/gruesse");
}

export async function deleteGreeting(formData: FormData): Promise<void> {
  const user = await moderator();
  const id = String(formData.get("id") ?? "");
  if (!user || !ObjectId.isValid(id)) return;
  const deleted = await greetings().findOneAndDelete({ _id: new ObjectId(id) });
  after(() => removeGreetingMessage(deleted?.discordMessageId));
  revalidate();
}
