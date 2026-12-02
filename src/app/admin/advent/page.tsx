import type { Metadata } from "next";
import { adventDoors } from "@/db/collections";
import { requireCan } from "@/lib/session";
import { ADVENT_DOORS, ADVENT_TEXT_MAX, DEFAULT_ADVENT_DOORS, getAdventState } from "@/lib/advent";
import { EntityManager } from "@/components/admin/entity-manager";
import type { EntityRow, FieldDef } from "@/components/admin/entity-types";
import { AdminNotice, AdminPageHeader } from "@/components/admin/admin-ui";
import { ButtonLink } from "@/components/common/button-link";
import { saveAdventDoor, deleteAdventDoor } from "./actions";

export const metadata: Metadata = { title: "Adventskalender · Admin", robots: { index: false } };
export const dynamic = "force-dynamic";

/**
 * Die 24 Tueren von /advent. Was hier fehlt, fuellt der Startbestand aus
 * src/lib/advent.ts — eine geloeschte Tuer ist also nie leer.
 */
export default async function AdventAdminPage() {
  // Ein ausgeblendeter Menuepunkt ist kein Schutz — die Seite prueft selbst.
  await requireCan("article", ["update"]);

  const items = await adventDoors().find().sort({ day: 1 }).toArray();
  const state = getAdventState();
  const stored = new Set(items.map((item) => item.day));
  const missing = DEFAULT_ADVENT_DOORS.filter((door) => !stored.has(door.day)).map((door) => door.day);

  const fields: FieldDef[] = [
    { name: "title", label: "Titel", type: "text", required: true, placeholder: "Frohe Weihnachten" },
    {
      name: "text",
      label: "Text",
      type: "textarea",
      rows: 5,
      required: true,
      hint: `Reiner Text, höchstens ${ADVENT_TEXT_MAX} Zeichen.`,
    },
    {
      name: "href",
      label: "Link",
      type: "text",
      placeholder: "/charts",
      hint: "Optional. Eine Seite von VoltFM wie /charts oder eine https-Adresse.",
    },
    { name: "linkLabel", label: "Beschriftung des Links", type: "text", placeholder: "Zu den Charts" },
    { name: "day", label: "Tür", type: "number", side: true, required: true, min: 1, max: ADVENT_DOORS },
  ];

  const rows: EntityRow[] = items.map((item) => ({
    id: item._id.toHexString(),
    title: `Tür ${item.day}: ${item.title}`,
    meta: item.text,
    badge: item.day <= state.openUpTo ? "offen" : undefined,
    values: {
      day: item.day,
      title: item.title,
      text: item.text,
      href: item.href ?? "",
      linkLabel: item.linkLabel ?? "",
    },
  }));

  return (
    <>
      <AdminPageHeader
        title="Adventskalender"
        description="Was hinter den 24 Türen auf /advent steckt. Eine Tür geht an ihrem Tag um Mitternacht (Senderzeit) auf, vorher verlässt ihr Inhalt den Server nicht."
      />
      <div className="mb-2">
        <ButtonLink href="/advent" variant="secondary" size="sm">
          Kalender ansehen
        </ButtonLink>
      </div>
      {missing.length > 0 && (
        <AdminNotice>
          {missing.length === ADVENT_DOORS
            ? "Noch keine Tür gespeichert. Auf der Seite steht der Startbestand, bis die Migration gelaufen ist oder du Türen anlegst."
            : `Tür ${missing.join(", ")} zeigt den Startbestand.`}
        </AdminNotice>
      )}
      <EntityManager
        rows={rows}
        fields={fields}
        saveAction={saveAdventDoor}
        deleteAction={deleteAdventDoor}
        singular="Tür"
        addLabel="Tür anlegen"
        emptyText="Noch keine Tür gespeichert."
      />
    </>
  );
}
