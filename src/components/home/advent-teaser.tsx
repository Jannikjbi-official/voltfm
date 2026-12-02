import Link from "next/link";
import { Icon, GiftIcon } from "@/lib/icons";

/**
 * Hinweis auf den Adventskalender unter der Buehne, nur in der Weihnachtszeit
 * (die Startseite entscheidet). Bewusst ohne Tuernummer: Die Startseite wird
 * stuendlich neu gebaut und zeigte nach Mitternacht sonst noch die von gestern.
 */
export function AdventTeaser({ after }: { after: boolean }) {
  return (
    <Link
      href="/advent"
      className="display-panel group flex items-stretch overflow-hidden rounded-[var(--radius)] transition-colors"
    >
      <span className="flex shrink-0 items-center gap-2 border-r border-white/10 px-4 py-3 font-meta text-display-muted group-hover:text-volt">
        <Icon icon={GiftIcon} className="text-volt" />
        advent
      </span>
      <span className="flex min-w-0 flex-1 items-center px-4 text-[0.95rem] text-display-foreground group-hover:text-volt">
        <span className="truncate">
          {after
            ? "Alle 24 Türen sind offen. Frohe Weihnachten."
            : "Jeden Tag eine neue Tür bis Heiligabend. Heute schon reingeschaut?"}
        </span>
      </span>
      <span className="hidden shrink-0 items-center border-l border-white/10 px-4 text-sm font-semibold text-volt group-hover:underline sm:flex">
        Zum Kalender
      </span>
    </Link>
  );
}
