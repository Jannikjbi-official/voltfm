import type { Metadata } from "next";
import { articleTemplates } from "@/db/collections";
import { requireCan } from "@/lib/session";
import { listCategories } from "@/services/content";
import { EntityManager } from "@/components/admin/entity-manager";
import type { EntityRow, FieldDef } from "@/components/admin/entity-types";
import { AdminPageHeader } from "@/components/admin/admin-ui";
import { ButtonLink } from "@/components/common/button-link";
import { saveTemplate, deleteTemplate } from "./actions";

export const metadata: Metadata = { title: "Vorlagen · Admin", robots: { index: false } };
export const dynamic = "force-dynamic";

/**
 * Vorlagen fuer neue Artikel. Sie fuellen das Formular nur vor; was daraus
 * entsteht, ist ein normaler Artikel und laeuft durch dieselbe Pruefung.
 */
export default async function TemplatesPage() {
  // Ein ausgeblendeter Menuepunkt ist kein Schutz — die Seite prueft selbst.
  await requireCan("article", ["update"]);

  const [items, categories] = await Promise.all([
    articleTemplates().find().sort({ order: 1, name: 1 }).toArray(),
    listCategories(),
  ]);
  const categoryName = new Map(categories.map((c) => [c.slug, c.name]));

  const fields: FieldDef[] = [
    { name: "name", label: "Name der Vorlage", type: "text", required: true, placeholder: "Event-Ankündigung" },
    { name: "description", label: "Wofür", type: "text", hint: "Eine Zeile, erscheint bei der Auswahl." },
    {
      name: "title",
      label: "Titel",
      type: "text",
      hint: "Was ersetzt werden muss, steht in eckigen Klammern, zum Beispiel [Datum].",
    },
    { name: "excerpt", label: "Kurztext", type: "textarea", rows: 2 },
    {
      name: "content",
      label: "Text (Markdown)",
      type: "textarea",
      rows: 16,
      hint: "Genau so, wie er im Editor stehen soll. Bilder lieber erst im Artikel einfügen.",
    },
    {
      name: "categorySlug",
      label: "Kategorie",
      type: "select",
      side: true,
      options: categories.map((c) => ({ value: c.slug, label: c.name })),
    },
    { name: "tags", label: "Schlagwörter", type: "text", side: true, hint: "Mit Komma getrennt." },
    { name: "order", label: "Reihenfolge", type: "number", side: true, min: 0, max: 999, defaultValue: 99 },
  ];

  const rows: EntityRow[] = items.map((item) => ({
    id: item._id.toHexString(),
    title: item.name,
    meta: item.description,
    badge: item.categorySlug ? categoryName.get(item.categorySlug) ?? item.categorySlug : undefined,
    values: {
      name: item.name,
      description: item.description ?? "",
      title: item.title,
      excerpt: item.excerpt,
      content: item.content,
      categorySlug: item.categorySlug ?? "",
      tags: item.tags.join(", "),
      order: item.order,
    },
  }));

  return (
    <>
      <AdminPageHeader
        title="Vorlagen"
        description="Gerüste für wiederkehrende Beiträge. Unter „Neuer Artikel“ wählst du eine aus, und das Formular ist vorausgefüllt."
      />
      <div className="mb-2">
        <ButtonLink href="/admin/news/new" variant="secondary" size="sm">
          Zum neuen Artikel
        </ButtonLink>
      </div>
      <EntityManager
        rows={rows}
        fields={fields}
        saveAction={saveTemplate}
        deleteAction={deleteTemplate}
        singular="Vorlage"
        addLabel="Vorlage anlegen"
        emptyText="Noch keine Vorlage angelegt."
      />
    </>
  );
}
