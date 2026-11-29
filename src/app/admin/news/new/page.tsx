import type { Metadata } from "next";
import Link from "next/link";
import { ObjectId } from "mongodb";
import { cn } from "@heroui/react";
import { ArticleForm, type ArticlePrefill } from "@/components/admin/article-form";
import { listCategories } from "@/services/content";
import { articleTemplates } from "@/db/collections";
import { can, requireAdmin } from "@/lib/session";
import { AdminPageHeader } from "@/components/admin/admin-ui";
import { Icon, EditIcon, PlusIcon } from "@/lib/icons";

export const metadata: Metadata = { title: "Neuer Artikel · Admin", robots: { index: false } };
export const dynamic = "force-dynamic";

async function loadTemplates() {
  try {
    return await articleTemplates().find().sort({ order: 1, name: 1 }).toArray();
  } catch (error) {
    console.error("[admin] Vorlagen nicht lesbar", error);
    return [];
  }
}

export default async function NewArticlePage({
  searchParams,
}: {
  searchParams: Promise<{ vorlage?: string }>;
}) {
  const [{ vorlage }, user, categories, templates] = await Promise.all([
    searchParams,
    requireAdmin(),
    listCategories(),
    loadTemplates(),
  ]);
  const profile = user as typeof user & { username?: string | null };

  const chosen =
    vorlage && ObjectId.isValid(vorlage) ? templates.find((t) => t._id.equals(new ObjectId(vorlage))) : undefined;
  const prefill: ArticlePrefill | undefined = chosen && {
    title: chosen.title,
    excerpt: chosen.excerpt,
    content: chosen.content,
    categorySlug: chosen.categorySlug,
    tags: chosen.tags,
  };

  return (
    <>
      <AdminPageHeader
        title="Neuer Artikel"
        description={
          chosen
            ? `Vorlage „${chosen.name}“. Ersetz alles in eckigen Klammern, dann speichern.`
            : "Leer anfangen oder eine Vorlage wählen. Als Entwurf speichern oder direkt veröffentlichen."
        }
      />

      {/* Die Vorlagen als Tastenreihe: die gewaehlte ist gelb. */}
      {(templates.length > 0 || can(user, "article", ["update"])) && (
        <nav aria-label="Vorlagen" className="surface-card mb-2 rounded-[var(--radius)] p-2">
          <ul className="flex flex-wrap gap-1.5">
            <li>
              <TemplateLink href="/admin/news/new" active={!chosen} label="Leer anfangen" />
            </li>
            {templates.map((template) => (
              <li key={template._id.toHexString()}>
                <TemplateLink
                  href={`/admin/news/new?vorlage=${template._id.toHexString()}`}
                  active={chosen?._id.equals(template._id) ?? false}
                  label={template.name}
                  title={template.description}
                />
              </li>
            ))}
            <li className="ml-auto">
              <Link
                href="/admin/news/vorlagen"
                className="inline-flex h-9 items-center gap-2 rounded-[var(--radius)] px-3 text-sm font-medium text-muted transition-colors hover:text-foreground"
              >
                <Icon icon={EditIcon} />
                Vorlagen bearbeiten
              </Link>
            </li>
          </ul>
        </nav>
      )}

      {/* key: Beim Wechsel der Vorlage frisch aufbauen, sonst blieben die alten Werte stehen. */}
      <ArticleForm
        key={chosen?._id.toHexString() ?? "leer"}
        categories={categories}
        prefill={prefill}
        authorName={profile.name || profile.username || "VoltFM"}
      />
    </>
  );
}

function TemplateLink({
  href,
  active,
  label,
  title,
}: {
  href: string;
  active: boolean;
  label: string;
  title?: string;
}) {
  return (
    <Link
      href={href}
      title={title}
      aria-current={active ? "page" : undefined}
      className={cn(
        "inline-flex h-9 items-center gap-2 rounded-[var(--radius)] px-3 text-sm font-semibold transition-colors",
        active ? "key bg-volt text-graphite" : "well text-foreground hover:bg-surface",
      )}
    >
      {!active && href === "/admin/news/new" && <Icon icon={PlusIcon} className="text-xs" />}
      {label}
    </Link>
  );
}
