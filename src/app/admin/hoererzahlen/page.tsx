import type { Metadata } from "next";
import { requireCan } from "@/lib/session";
import { adminListListeningMonths } from "@/services/content/listening";
import { EntityManager } from "@/components/admin/entity-manager";
import type { EntityRow, FieldDef } from "@/components/admin/entity-types";
import { AdminPageHeader } from "@/components/admin/admin-ui";
import { formatStat, monthLabel } from "@/lib/listening-stats";
import { saveListeningMonth, deleteListeningMonth } from "./actions";

export const metadata: Metadata = { title: "Hörerzahlen · Admin", robots: { index: false } };
export const dynamic = "force-dynamic";

/** Der Monat nach dem jüngsten Eintrag, als Vorschlag für den nächsten. */
function nextMonth(latest: string | undefined): string {
  if (!latest) return "";
  const [y, m] = latest.split("-").map(Number);
  return m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, "0")}`;
}

export default async function Page() {
  // Ein ausgeblendeter Menuepunkt ist kein Schutz — die Seite prueft selbst.
  await requireCan("timeline", ["update"]);

  const items = await adminListListeningMonths();

  const fields: FieldDef[] = [
    {
      name: "month",
      label: "Monat",
      type: "text",
      required: true,
      placeholder: "2027-01",
      defaultValue: nextMonth(items[0]?.month),
      hint: "Als JJJJ-MM, zum Beispiel 2027-01. „01/2027“ oder „Januar 2027“ geht auch.",
    },
    {
      name: "hours",
      label: "Hörstunden",
      type: "number",
      required: true,
      min: 0,
      hint: "Aus der laut.fm-Statistik der Station, Monatswert. Ohne Komma, gern gerundet.",
    },
    {
      name: "listeners",
      label: "Hörer",
      type: "number",
      required: true,
      min: 0,
      hint: "Die Hörerzahl desselben Monats aus der laut.fm-Statistik.",
    },
    {
      name: "until",
      label: "Stand vom",
      type: "date",
      side: true,
      hint: "Nur, wenn der Monat noch läuft. Er erscheint dann heller und mit „bis …“. Für einen abgeschlossenen Monat leer lassen. Sobald der nächste Monat eingetragen ist, gilt dieser als abgeschlossen.",
    },
  ];

  const rows: EntityRow[] = items.map((item) => ({
    id: item.id,
    title: monthLabel(item),
    meta: `${formatStat(item.hours)} Hörstunden, ${formatStat(item.listeners)} Hörer`,
    badge: item.until ? "Läuft noch" : undefined,
    tone: "accent",
    values: {
      month: item.month,
      hours: item.hours,
      listeners: item.listeners,
      until: item.until ?? "",
    },
  }));

  return (
    <>
      <AdminPageHeader
        title="Hörerzahlen"
        description="Hörstunden und Hörer pro Monat für „Wer zuhört“ auf Über uns und für den Pressebereich. Einmal im Monat die Werte aus der laut.fm-Statistik eintragen."
      />

      <EntityManager
        rows={rows}
        fields={fields}
        saveAction={saveListeningMonth}
        deleteAction={deleteListeningMonth}
        singular="Monat"
        addLabel="Monat eintragen"
        emptyText="Noch keine Monatswerte eingetragen."
      />
    </>
  );
}
