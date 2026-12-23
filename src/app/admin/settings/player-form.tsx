"use client";

import { useActionState } from "react";
import { Button } from "@heroui/react";
import { FormMessage, SelectField } from "@/components/common/form-field";
import type { EntityFormState } from "@/components/admin/entity-types";
import { Icon, CheckIcon, LoadingIcon } from "@/lib/icons";
import { radio } from "@/lib/site";
import { savePlayerSetting } from "./actions";

const initialState: EntityFormState = { status: "idle" };

/** Player auf der Seite oder Link zu lautstation.de — wirkt sofort, ohne Deployment. */
export function PlayerForm({ available, enabled }: { available: boolean; enabled: boolean }) {
  const [state, formAction, pending] = useActionState(savePlayerSetting, initialState);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <SelectField
        name="player"
        label="Hören auf voltfm.xyz"
        defaultValue={available && enabled ? "embed" : "link"}
        disabled={!available}
        description={
          available
            ? `Mit dem Link öffnet der Play-Knopf den Webplayer von ${radio.externalName} in einem neuen Fenster, wie früher. Laut.fm erlaubt nur das Verlinken ihrer Streams, nicht das Einbinden (§ 6 Abs. 9 der Nutzungsbedingungen).`
            : "Der Player ist auf diesem Server ganz abgeschaltet (NEXT_PUBLIC_RADIO_EMBED), es gilt immer der Link."
        }
        options={[
          { value: "embed", label: "Player auf der Seite" },
          { value: "link", label: `Link zu ${radio.externalName}` },
        ]}
      />

      {state.status !== "idle" && state.message && (
        <FormMessage status={state.status === "error" ? "error" : "success"}>{state.message}</FormMessage>
      )}

      {available && (
        <div>
          <Button type="submit" variant="primary" isDisabled={pending}>
            <Icon icon={pending ? LoadingIcon : CheckIcon} spin={pending} />
            {pending ? "Wird gespeichert …" : "Speichern"}
          </Button>
        </div>
      )}
    </form>
  );
}
