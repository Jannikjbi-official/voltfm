import type { Metadata } from "next";
import { PageHeader } from "@/components/common/page-header";
import { getAdventState } from "@/lib/advent";
import { listOpenAdventDoors } from "@/services/content/advent";
import { AdventCalendar } from "./advent-calendar";

export const metadata: Metadata = {
  title: "Adventskalender",
  description: "Bis Heiligabend jeden Tag eine Tür: der Adventskalender von VoltFM.",
  alternates: { canonical: "/advent" },
};

/* Um Mitternacht (Senderzeit) geht die naechste Tuer auf — pro Anfrage
   rechnen statt einen Stand aus dem Cache zu zeigen. */
export const dynamic = "force-dynamic";

export default async function AdventPage() {
  const state = getAdventState();
  const doors = await listOpenAdventDoors(state.openUpTo);

  const description =
    state.phase === "running"
      ? `Bis Heiligabend geht jeden Tag eine Tür auf. Heute ist Tür ${state.today} dran.`
      : state.phase === "after"
        ? "Alle 24 Türen sind offen. Frohe Weihnachten und einen guten Start ins neue Jahr."
        : "Der Kalender ist wieder ab dem 1. Dezember da.";

  return (
    <>
      <PageHeader
        title="Adventskalender"
        description={description}
        breadcrumbs={[
          { href: "/", label: "Start" },
          { href: "/advent", label: "Adventskalender" },
        ]}
        size="large"
      />
      <section className="shell py-8">
        <AdventCalendar
          doors={doors}
          openUpTo={state.openUpTo}
          today={state.today}
          year={state.year}
          phase={state.phase}
        />
      </section>
    </>
  );
}
