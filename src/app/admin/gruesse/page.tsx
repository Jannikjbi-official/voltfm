import type { Metadata } from "next";
import { buttonVariants } from "@heroui/react";
import { greetings } from "@/db/collections";
import { requireCan } from "@/lib/session";
import { formatDateTime } from "@/lib/format";
import type { Greeting, GreetingStatus } from "@/types/content";
import { AdminPageHeader, AdminPanel, StatusBadge } from "@/components/admin/admin-ui";
import { Icon, CheckIcon, CloseIcon, DeleteIcon } from "@/lib/icons";
import { approveGreeting, rejectGreeting, deleteGreeting } from "./actions";

export const metadata: Metadata = { title: "Grüße · Admin", robots: { index: false } };
export const dynamic = "force-dynamic";

const STATUS: Record<GreetingStatus, { label: string; color: "warning" | "success" | "default" }> = {
  pending: { label: "wartet", color: "warning" },
  approved: { label: "auf der Seite", color: "success" },
  rejected: { label: "abgelehnt", color: "default" },
};

/**
 * Hoerer-Gruesse freigeben. Neue stehen oben; freigegeben heisst: auf /gruesse
 * und, solange er juenger als zwei Wochen ist, im Laufband der Startseite.
 */
export default async function AdminGreetingsPage() {
  // Ein ausgeblendeter Menuepunkt ist kein Schutz — die Seite prueft selbst.
  await requireCan("greeting", ["moderate"]);

  const [pending, done] = await Promise.all([
    greetings().find({ status: "pending" }).sort({ createdAt: 1 }).toArray(),
    greetings().find({ status: { $ne: "pending" } }).sort({ createdAt: -1 }).limit(50).toArray(),
  ]);

  return (
    <>
      <AdminPageHeader
        title="Grüße"
        description="Grüße von Hörern. Öffentlich wird nur, was du freigibst. Im Zweifel lieber ablehnen."
      />
      <div className="grid grid-cols-1 items-start gap-2 xl:grid-cols-2">
        <AdminPanel
          title="Warten auf Freigabe"
          titleId="gruesse-offen"
          description={pending.length ? `${pending.length} offen, älteste zuerst` : "Nichts offen"}
          bodyClassName="p-0"
        >
          <GreetingList items={pending} empty="Gerade wartet nichts." />
        </AdminPanel>
        <AdminPanel title="Erledigt" titleId="gruesse-erledigt" description="Die letzten 50" bodyClassName="p-0">
          <GreetingList items={done} empty="Noch nichts entschieden." />
        </AdminPanel>
      </div>
    </>
  );
}

function GreetingList({ items, empty }: { items: Greeting[]; empty: string }) {
  if (items.length === 0) {
    return <p className="m-4 well rounded-[var(--radius)] px-4 py-5 text-sm text-muted">{empty}</p>;
  }
  return (
    <ul className="divide-y divide-separator">
      {items.map((item) => {
        const id = item._id!.toHexString();
        return (
          <li key={id} className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-start sm:justify-between sm:px-5">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-bold text-foreground">{item.name}</span>
                <span className="font-mono text-[0.7rem] text-muted">{formatDateTime(item.createdAt)}</span>
                <StatusBadge color={STATUS[item.status].color}>{STATUS[item.status].label}</StatusBadge>
              </div>
              <p className="mt-1.5 text-sm leading-relaxed break-words text-foreground/90">{item.text}</p>
              {item.forShowTitle && (
                <p className="mt-1 text-xs font-semibold text-accent-text">
                  Für die Sendung: {item.forShowTitle}
                  {item.readOnAirAt ? ", vorgelesen" : ""}
                </p>
              )}
              {item.reviewedBy && <p className="mt-1 text-xs text-muted">entschieden von {item.reviewedBy}</p>}
            </div>
            <div className="flex shrink-0 gap-1">
              {item.status !== "approved" && (
                <form action={approveGreeting}>
                  <input type="hidden" name="id" value={id} />
                  <button type="submit" className={buttonVariants({ variant: "primary", size: "sm" })}>
                    <Icon icon={CheckIcon} />
                    Freigeben
                  </button>
                </form>
              )}
              {item.status !== "rejected" && (
                <form action={rejectGreeting}>
                  <input type="hidden" name="id" value={id} />
                  <button type="submit" className={buttonVariants({ variant: "secondary", size: "sm" })}>
                    <Icon icon={CloseIcon} />
                    {item.status === "approved" ? "Zurückziehen" : "Ablehnen"}
                  </button>
                </form>
              )}
              <form action={deleteGreeting}>
                <input type="hidden" name="id" value={id} />
                <button
                  type="submit"
                  aria-label={`Gruß von ${item.name} löschen`}
                  className={buttonVariants({ variant: "ghost", size: "sm", isIconOnly: true })}
                >
                  <Icon icon={DeleteIcon} className="text-danger" />
                </button>
              </form>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
