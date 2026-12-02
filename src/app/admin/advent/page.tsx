import type { Metadata } from "next";
import { adventItems } from "@/db/collections";
import { requireCan } from "@/lib/session";
import { ADVENT_DOORS, ADVENT_TEXT_MAX } from "@/lib/advent";
import { EntityManager } from "@/components/admin/entity-manager";
import type { EntityRow, FieldDef } from "@/components/admin/entity-types";
import { AdminNotice, AdminPageHeader } from "@/components/admin/admin-ui";
import { ButtonLink } from "@/components/common/button-link";
import { saveAdventItem, deleteAdventItem } from "./actions";

export const metadata: Metadata = { title: "Adventskalender · Admin", robots: { index: false } };
export const dynamic = "force-dynamic";

/**
 * Der Topf des Kalenders. Jeder Besucher bekommt eine eigene Mischung:
 * Inhalte mit festem Tag stehen immer hinter dieser Tuer, alle anderen
 * wandern. Je mehr wandernde Inhalte, desto verschiedener die Kalender.
 */
export default async function AdventAdminPage() {
  // Ein ausgeblendeter Menuepunkt ist kein Schutz — die Seite prueft selbst.
  await requireCan("article", ["update"]);

  const items = await adventItems().find().sort({ day: 1, title: 1 }).toArray();
  const fixedDays = new Set(items.filter((item) => item.day).map((item) => item.day));
  const wandering = items.filter((item) => !item.day).length;
  const freeDays = ADVENT_DOORS - fixedDays.size;

  const fields: FieldDef[] = [
    { name: "title", label: "Titel", type: "text", required: true, placeholder: "Bratäpfel" },
    {
      name: "text",
      label: "Text",
      type: "textarea",
      rows: 5,
      required: true,
      hint: `Reiner Text, höchstens ${ADVENT_TEXT_MAX} Zeichen. Bitte nur, was stimmt, und nichts mit Geld oder Preisen.`,
    },
    {
      name: "href",
      label: "Link",
      type: "text",
      placeholder: "/charts",
      hint: "Optional. Eine Seite von VoltFM wie /charts oder eine https-Adresse.",
    },
    { name: "linkLabel", label: "Beschriftung des Links", type: "text", placeholder: "Zu den Charts" },
    {
      name: "day",
      label: "Fester Tag",
      type: "number",
      side: true,
      min: 1,
      max: ADVENT_DOORS,
      hint: "Leer lassen: Der Inhalt wandert und steckt bei jedem hinter einer anderen Tür. Mit Tag (z. B. 6 für Nikolaus) steht er bei allen an diesem Tag.",
    },
  ];

  const rows: EntityRow[] = items.map((item) => ({
    id: item._id.toHexString(),
    title: item.title,
    meta: item.text,
    badge: item.day ? `Tür ${item.day}` : "wandert",
    values: {
      day: item.day ?? "",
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
        description="Was hinter den Türen auf /advent steckt. Jeder Besucher bekommt seine eigene Reihenfolge und Mischung. Eine Tür geht an ihrem Tag um Mitternacht (Senderzeit) auf, vorher verlässt ihr Inhalt den Server nicht."
      />
      <div className="mb-2">
        <ButtonLink href="/advent" variant="secondary" size="sm">
          Kalender ansehen
        </ButtonLink>
      </div>
      {items.length === 0 ? (
        <AdminNotice>Noch nichts gespeichert. Auf der Seite steht der Startbestand, bis die Migration gelaufen ist.</AdminNotice>
      ) : (
        wandering < freeDays && (
          <AdminNotice>
            {`${freeDays} Türen haben keinen festen Inhalt, aber nur ${wandering} Einträge wandern. Dann wiederholt sich etwas, und die Kalender unterscheiden sich kaum. Leg mehr wandernde Einträge an.`}
          </AdminNotice>
        )
      )}
      <EntityManager
        rows={rows}
        fields={fields}
        saveAction={saveAdventItem}
        deleteAction={deleteAdventItem}
        singular="Eintrag"
        addLabel="Eintrag anlegen"
        emptyText="Noch nichts gespeichert."
      />
    </>
  );
}
