import type { Metadata } from "next";
import { buttonVariants } from "@heroui/react";

import { greetings } from "@/db/collections";
import { requireCan } from "@/lib/session";
import { formatTime } from "@/lib/format";
import { getFeaturedShow, getShowBySlug } from "@/services/content/featured-show";
import { AdminPageHeader, AdminPanel, StatCard } from "@/components/admin/admin-ui";
import { ShowCountdown } from "@/components/home/show-countdown";
import { RecentTracks } from "@/components/radio/recent-tracks";
import { ButtonLink } from "@/components/common/button-link";
import { Icon, CheckIcon, CloseIcon, GreetingIcon, RetryIcon, SendIcon, MicIcon } from "@/lib/icons";
import type { Greeting } from "@/types/content";
import { approveGreeting, rejectGreeting, toggleGreetingRead } from "../gruesse/actions";
import { PultClock } from "./auto-refresh";

export const metadata: Metadata = { title: "Sendungspult · Admin", robots: { index: false } };
export const dynamic = "force-dynamic";

/**
 * Das Pult für die laufende Sendung: Uhr, Restzeit, die Grüße, die in genau
 * dieser Sendung vorgelesen werden sollen, und was gerade läuft. Grüße lassen
 * sich hier freigeben und als vorgelesen abhaken.
 */
export default async function Page({ searchParams }: { searchParams: Promise<{ sendung?: string }> }) {
  // Ein ausgeblendeter Menuepunkt ist kein Schutz — die Seite prueft selbst.
  await requireCan("greeting", ["moderate"]);

  const { sendung } = await searchParams;
  const show = sendung ? await getShowBySlug(sendung) : await getFeaturedShow();
  const renderedAt = new Date();

  const items: Greeting[] = show
    ? await greetings().find({ forShow: show.slug, status: { $ne: "rejected" } }).sort({ createdAt: 1 }).toArray().catch(() => [])
    : [];
  const pending = items.filter((g) => g.status === "pending");
  const toRead = items.filter((g) => g.status === "approved" && !g.readOnAirAt);
  const done = items.filter((g) => g.status === "approved" && g.readOnAirAt).reverse();

  return (
    <>
      <AdminPageHeader
        title="Sendungspult"
        description={
          show
            ? `${show.title}: Grüße zum Vorlesen, Restzeit und was gerade läuft.`
            : "Gerade läuft keine Sendung, und in den nächsten 36 Stunden ist keine geplant."
        }
      />

      {!show ? (
        <AdminPanel>
          <div className="flex flex-col items-start gap-3">
            <p className="text-muted">
              Das Pult nimmt die Sendung aus den Events: die, die gerade läuft, oder die nächste. Lege unter Events
              eine an, dann erscheint sie hier.
            </p>
            <ButtonLink href="/admin/events?neu=1" variant="primary">
              Event anlegen
            </ButtonLink>
          </div>
        </AdminPanel>
      ) : (
        <div className="flex flex-col gap-4">
          <div className="display-panel display-dots grid gap-6 rounded-[var(--radius)] p-6 sm:grid-cols-2 sm:p-8">
            <PultClock serverNow={renderedAt.getTime()} />
            <div>
              <p className="font-meta text-display-muted">{show.title}</p>
              <p className="mt-1 mb-3 font-dot text-lg text-volt">
                {formatTime(show.startsAt)} bis {show.endsAt ? formatTime(show.endsAt).replace(/^00:00$/, "24:00") : "offen"} Uhr
              </p>
              <ShowCountdown startsAt={show.startsAt} endsAt={show.endsAt} serverNow={renderedAt.getTime()} />
            </div>
          </div>

          <div className="grid gap-2 sm:grid-cols-3">
            <StatCard label="Zum Vorlesen" value={toRead.length} icon={MicIcon} accent />
            <StatCard label="Warten auf Freigabe" value={pending.length} icon={GreetingIcon} />
            <StatCard label="Schon vorgelesen" value={done.length} icon={CheckIcon} />
          </div>

          <div className="grid items-start gap-4 xl:grid-cols-12">
            <div className="flex flex-col gap-4 xl:col-span-8">
              <AdminPanel
                title="Zum Vorlesen"
                titleId="pult-vorlesen"
                description={toRead.length ? "Älteste zuerst. Nach dem Vorlesen abhaken." : undefined}
                bodyClassName="p-0"
              >
                {toRead.length === 0 ? (
                  <Empty>
                    Gerade liegt nichts zum Vorlesen bereit. Neue Grüße für die Sendung kommen über voltfm.xyz/gruesse
                    rein.
                  </Empty>
                ) : (
                  <ul className="divide-y divide-separator">
                    {toRead.map((g) => (
                      <li key={g._id!.toHexString()} className="flex flex-col gap-3 px-5 py-5 sm:flex-row sm:items-start sm:justify-between">
                        <div className="min-w-0 flex-1">
                          <p className="text-xl leading-snug font-semibold break-words text-foreground">{g.text}</p>
                          <p className="mt-1.5 text-sm text-muted">
                            von <span className="font-bold text-foreground">{g.name}</span>, {formatTime(g.createdAt)} Uhr
                          </p>
                        </div>
                        <form action={toggleGreetingRead} className="shrink-0">
                          <input type="hidden" name="id" value={g._id!.toHexString()} />
                          <input type="hidden" name="read" value="1" />
                          <button type="submit" className={buttonVariants({ variant: "primary" })}>
                            <Icon icon={CheckIcon} />
                            Vorgelesen
                          </button>
                        </form>
                      </li>
                    ))}
                  </ul>
                )}
              </AdminPanel>

              <AdminPanel
                title="Warten auf Freigabe"
                titleId="pult-offen"
                description={pending.length ? "Erst freigeben, dann liegen sie oben zum Vorlesen." : undefined}
                bodyClassName="p-0"
              >
                {pending.length === 0 ? (
                  <Empty>Nichts offen.</Empty>
                ) : (
                  <ul className="divide-y divide-separator">
                    {pending.map((g) => {
                      const id = g._id!.toHexString();
                      return (
                        <li key={id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-start sm:justify-between">
                          <div className="min-w-0 flex-1">
                            <p className="leading-snug break-words text-foreground">{g.text}</p>
                            <p className="mt-1 text-sm text-muted">
                              von <span className="font-bold text-foreground">{g.name}</span>, {formatTime(g.createdAt)} Uhr
                            </p>
                          </div>
                          <div className="flex shrink-0 gap-1">
                            <form action={approveGreeting}>
                              <input type="hidden" name="id" value={id} />
                              <button type="submit" className={buttonVariants({ variant: "primary", size: "sm" })}>
                                <Icon icon={CheckIcon} />
                                Freigeben
                              </button>
                            </form>
                            <form action={rejectGreeting}>
                              <input type="hidden" name="id" value={id} />
                              <button type="submit" className={buttonVariants({ variant: "secondary", size: "sm" })}>
                                <Icon icon={CloseIcon} />
                                Ablehnen
                              </button>
                            </form>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </AdminPanel>

              {done.length > 0 && (
                <AdminPanel title="Schon vorgelesen" titleId="pult-erledigt" description="Neueste zuerst" bodyClassName="p-0">
                  <ul className="divide-y divide-separator">
                    {done.map((g) => (
                      <li key={g._id!.toHexString()} className="flex items-start justify-between gap-3 px-5 py-3">
                        <p className="min-w-0 text-sm break-words text-muted">
                          <span className="font-semibold text-foreground">{g.name}:</span> {g.text}
                          <span className="ml-1 font-mono text-[0.7rem]">{g.readOnAirAt ? formatTime(g.readOnAirAt) : ""}</span>
                        </p>
                        <form action={toggleGreetingRead} className="shrink-0">
                          <input type="hidden" name="id" value={g._id!.toHexString()} />
                          <input type="hidden" name="read" value="0" />
                          <button type="submit" className={buttonVariants({ variant: "ghost", size: "sm" })}>
                            <Icon icon={RetryIcon} />
                            Wieder öffnen
                          </button>
                        </form>
                      </li>
                    ))}
                  </ul>
                </AdminPanel>
              )}
            </div>

            <div className="flex flex-col gap-4 xl:col-span-4">
              <AdminPanel title="Läuft gerade" titleId="pult-titel">
                <RecentTracks limit={5} emptyText="Die Titelliste ist gerade nicht erreichbar." />
              </AdminPanel>
              <AdminPanel title="Für die Hörer" titleId="pult-hinweis">
                <p className="text-sm text-muted">
                  Grüße für die Sendung schicken Hörer auf voltfm.xyz/gruesse, mit Häkchen bei &bdquo;In der Sendung
                  vorlesen lassen&ldquo;. Das Häkchen gibt es, solange diese Sendung läuft oder als Nächstes kommt.
                </p>
                <ButtonLink href="/gruesse" variant="secondary" size="sm" className="mt-3">
                  <Icon icon={SendIcon} />
                  Grüße-Seite öffnen
                </ButtonLink>
              </AdminPanel>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function Empty({ children }: { children: React.ReactNode }) {
  return <p className="m-4 well rounded-[var(--radius)] px-4 py-5 text-sm text-muted">{children}</p>;
}
