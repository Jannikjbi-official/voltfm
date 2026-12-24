"use client";

import { useActionState, useState } from "react";
import { FormMessage, TextField } from "@/components/common/form-field";
import { buttonVariants } from "@heroui/react";
import { Icon, SendIcon } from "@/lib/icons";
import { GREETING_NAME_MAX, GREETING_TEXT_MAX } from "@/lib/greetings";
import { submitGreeting, type GreetingFormState } from "./actions";

const initial: GreetingFormState = { status: "idle" };

/** Das Formular fuer einen Gruss — Name und eine Zeile Text. */
export function GreetingForm({ defaultName, show }: { defaultName: string; show?: { slug: string; title: string } | null }) {
  const [text, setText] = useState("");
  // Nach dem Abschicken das Feld leeren — im Action-Ablauf, nicht in einem Effekt.
  const [state, action, pending] = useActionState(async (prev: GreetingFormState, formData: FormData) => {
    const result = await submitGreeting(prev, formData);
    if (result.status === "success") setText("");
    return result;
  }, initial);
  const left = GREETING_TEXT_MAX - text.length;

  return (
    <form action={action} className="flex flex-col gap-4">
      {state.status !== "idle" && state.message && (
        <FormMessage status={state.status === "success" ? "success" : "error"}>{state.message}</FormMessage>
      )}
      <TextField
        name="name"
        label="Dein Name"
        description="So steht es neben deinem Gruß."
        defaultValue={defaultName}
        maxLength={GREETING_NAME_MAX}
        required
      />
      <div className="flex flex-col gap-1.5">
        <label htmlFor="gruss-text" className="text-sm font-semibold text-foreground">
          Dein Gruß
        </label>
        <textarea
          id="gruss-text"
          name="text"
          required
          rows={3}
          maxLength={GREETING_TEXT_MAX}
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder="Grüße an alle, die gerade mithören"
          aria-describedby="gruss-hinweis"
          className="input well min-h-24 w-full resize-y rounded-[var(--radius)] border border-border focus-visible:border-volt"
        />
        <p id="gruss-hinweis" className="flex justify-between gap-3 text-xs text-muted">
          <span>Eine Zeile, ohne Links. Wir geben jeden Gruß vorher frei.</span>
          <span className="font-mono tabular-nums" aria-live="polite">
            {left}
          </span>
        </p>
      </div>
      {show && (
        <label className="well flex cursor-pointer items-start gap-3 rounded-[var(--radius)] border border-border px-4 py-3">
          <input type="checkbox" name="sendung" value={show.slug} defaultChecked className="mt-1 size-4 accent-[var(--volt)]" />
          <span className="text-sm">
            <span className="font-semibold text-foreground">In der Sendung vorlesen lassen</span>
            <span className="block text-muted">Für &bdquo;{show.title}&ldquo;. Wir können nicht jeden Gruß versprechen, geben uns aber Mühe.</span>
          </span>
        </label>
      )}
      <div>
        <button type="submit" disabled={pending} className={buttonVariants({ variant: "primary" })}>
          <Icon icon={SendIcon} />
          {pending ? "Wird geschickt …" : "Gruß schicken"}
        </button>
      </div>
    </form>
  );
}
