import type { Metadata } from "next";
import { PageHeader } from "@/components/common/page-header";
import { ButtonLink } from "@/components/common/button-link";
import { greetings } from "@/db/collections";
import { getCurrentUser } from "@/lib/session";
import { formatDateTime } from "@/lib/format";
import { listApprovedGreetings } from "@/services/content/greetings";
import { GreetingForm } from "./greeting-form";
import { getFeaturedShow } from "@/services/content/featured-show";
import { deleteOwnGreeting } from "./actions";

export const metadata: Metadata = {
  title: "Grüße",
  description: "Grüße von Hörerinnen und Hörern an alle, die bei VoltFM mithören. Schick deinen eigenen.",
  alternates: { canonical: "/gruesse" },
};

/* Haengt an der Sitzung (Formular, eigene Gruesse) — deshalb pro Anfrage. */
export const dynamic = "force-dynamic";

const STATUS_LABEL = { pending: "wartet auf Freigabe", approved: "auf der Seite", rejected: "nicht freigegeben" } as const;

async function ownGreetings(userId: string) {
  try {
    return await greetings()
      .find({ userId }, { projection: { text: 1, status: 1, createdAt: 1 } })
      .sort({ createdAt: -1 })
      .limit(10)
      .toArray();
  } catch {
    return [];
  }
}

export default async function GreetingsPage() {
  const [user, approved, show] = await Promise.all([getCurrentUser(), listApprovedGreetings(), getFeaturedShow()]);
  const mine = user ? await ownGreetings(user.id) : [];
  const profile = user as (typeof user & { username?: string | null }) | null;

  return (
    <>
      <PageHeader
        title="Grüße"
        description="Ein Gruß an alle, die gerade mithören. Freigegebene Grüße laufen eine Weile auf der Startseite und stehen in unserem Discord."
        breadcrumbs={[
          { href: "/", label: "Start" },
          { href: "/gruesse", label: "Grüße" },
        ]}
        size="large"
      />

      <section className="shell pt-2">
        <div className="grid items-start gap-2 lg:grid-cols-12">
          {/* Die Gruesse als Display, wie das Laufband auf der Startseite. */}
          <div className="display-panel display-dots rounded-[var(--radius)] p-6 sm:p-8 lg:col-span-7">
            <p className="flex items-center gap-2 font-meta text-display-muted">
              <span className="led" aria-hidden="true" />
              grüße
            </p>
            {approved.length === 0 ? (
              <p className="mt-6 font-dot text-xl text-volt">Noch keine Grüße. Schick den ersten.</p>
            ) : (
              <ul className="mt-5 flex flex-col divide-y divide-white/10">
                {approved.map((greeting) => (
                  <li key={greeting.id} className="py-4">
                    <p className="text-lg leading-snug break-words text-display-foreground">{greeting.text}</p>
                    <p className="mt-1.5 font-dot text-sm text-volt">
                      {greeting.name}{" "}
                      <span className="text-display-muted">{formatDateTime(greeting.createdAt)}</span>
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="flex flex-col gap-2 lg:col-span-5">
            <div id="gruss-schicken" className="scroll-mt-24 surface-card rounded-[var(--radius)] p-6 sm:p-8">
              <h2 className="font-display text-3xl text-foreground">Schick einen Gruß</h2>
              {user ? (
                <div className="mt-5">
                  <GreetingForm defaultName={(profile?.name || profile?.username || "").slice(0, 32)} show={show ? { slug: show.slug, title: show.title } : null} />
                </div>
              ) : (
                <div className="mt-4 flex flex-col items-start gap-4">
                  <p className="text-muted">
                    Zum Grüßen brauchst du ein Konto. Die Anmeldung geht mit Discord in ein paar Sekunden.
                  </p>
                  <ButtonLink href="/login?redirect=%2Fgruesse" variant="primary">
                    Anmelden und grüßen
                  </ButtonLink>
                </div>
              )}
            </div>

            {mine.length > 0 && (
              <div className="surface-card rounded-[var(--radius)] p-6">
                <h2 className="font-meta text-muted">deine grüße</h2>
                <ul className="mt-3 flex flex-col divide-y divide-separator">
                  {mine.map((greeting) => (
                    <li key={greeting._id.toHexString()} className="flex items-start justify-between gap-4 py-3">
                      <div className="min-w-0">
                        <p className="text-sm break-words text-foreground">{greeting.text}</p>
                        <p className="mt-1 text-xs text-muted">
                          {STATUS_LABEL[greeting.status]}, {formatDateTime(greeting.createdAt)}
                        </p>
                      </div>
                      <form action={deleteOwnGreeting}>
                        <input type="hidden" name="id" value={greeting._id.toHexString()} />
                        <button
                          type="submit"
                          className="shrink-0 text-sm font-medium text-muted underline-offset-4 hover:text-danger hover:underline"
                        >
                          Löschen
                        </button>
                      </form>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <p className="px-1 text-xs leading-relaxed text-muted">
              Wir zeigen deinen Namen und deinen Gruß, nichts von deinem Konto. Was wir dafür speichern, steht im{" "}
              <a href="/datenschutz#gruesse" className="underline underline-offset-4">
                Datenschutz
              </a>
              .
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
