import type { Metadata } from "next";
import { credentials } from "@/db/collections";
import { can, requireCan, rolesOf } from "@/lib/session";
import { formatDateTime } from "@/lib/format";
import { vaultConfigured } from "@/lib/vault";
import { VAULT_LEVELS, rolesSeeLevel, vaultLevelLabel } from "@/lib/vault-levels";
import type { VaultLevel } from "@/types/content";
import { EntityManager } from "@/components/admin/entity-manager";
import type { EntityRow, FieldDef } from "@/components/admin/entity-types";
import { AdminNotice, AdminPageHeader, AdminTable, StatusBadge, Td, Th, trClass } from "@/components/admin/admin-ui";
import { saveCredential, deleteCredential } from "./actions";
import { RevealButton } from "./reveal-button";

export const metadata: Metadata = { title: "Zugangsdaten · Admin", robots: { index: false } };
export const dynamic = "force-dynamic";

const TONE: Record<VaultLevel, EntityRow["tone"]> = { editor: "default", admin: "accent", owner: "warning" };

/**
 * Zugangsdaten fuers Team: Logins fuer laut.fm, Social Media, Server …
 *
 * Wer welchen Eintrag sieht, steht am Eintrag (Redaktion, Admins, nur
 * Inhaber). Die Liste enthaelt nie ein Passwort: Das kommt erst auf Knopfdruck
 * vom Server, verschluesselt gespeichert und nur fuer Berechtigte entschluesselt.
 */
export default async function ZugangsdatenPage() {
  // Ein ausgeblendeter Menuepunkt ist kein Schutz — die Seite prueft selbst.
  const user = await requireCan("vault", ["read"]);
  const roles = rolesOf(user);
  const manage = can(user, "vault", ["manage"]);
  const configured = vaultConfigured();

  const visibleLevels = VAULT_LEVELS.filter((level) => rolesSeeLevel(roles, level.value)).map((l) => l.value);
  const items = await credentials()
    .find({ level: { $in: visibleLevels } }, { projection: { secret: 0, notes: 0 } })
    .sort({ title: 1 })
    .toArray();

  const fields: FieldDef[] = [
    { name: "title", label: "Wofür", type: "text", required: true, placeholder: "laut.fm Stationsadmin" },
    { name: "username", label: "Benutzername oder E-Mail", type: "text" },
    {
      name: "secret",
      label: "Passwort",
      type: "password",
      required: true,
      hint: "Wird verschlüsselt gespeichert. Beim Bearbeiten leer lassen, wenn es gleich bleibt.",
    },
    { name: "url", label: "Adresse", type: "text", placeholder: "https://" },
    {
      name: "notes",
      label: "Notiz",
      type: "textarea",
      rows: 4,
      hint: "Optional, zum Beispiel Wiederherstellungscodes. Ebenfalls verschlüsselt. Beim Bearbeiten leer lassen, wenn sie gleich bleibt.",
    },
    {
      name: "level",
      label: "Wer darf das sehen?",
      type: "select",
      side: true,
      required: true,
      options: VAULT_LEVELS.filter((level) => visibleLevels.includes(level.value)).map((level) => ({
        value: level.value,
        label: level.label,
      })),
      defaultValue: visibleLevels.includes("admin") ? "admin" : visibleLevels[0],
    },
    { name: "clearNotes", label: "Gespeicherte Notiz entfernen", type: "checkbox", side: true },
  ];

  const meta = (item: (typeof items)[number]) =>
    [
      item.username,
      item.lastViewedAt ? `zuletzt angesehen von ${item.lastViewedBy} am ${formatDateTime(item.lastViewedAt)}` : null,
    ]
      .filter(Boolean)
      .join(", ");

  const rows: EntityRow[] = items.map((item) => ({
    id: item._id.toHexString(),
    title: item.title,
    meta: meta(item) || undefined,
    badge: vaultLevelLabel(item.level),
    tone: TONE[item.level],
    actions: configured ? <RevealButton id={item._id.toHexString()} title={item.title} /> : null,
    values: {
      title: item.title,
      username: item.username ?? "",
      url: item.url ?? "",
      level: item.level,
    },
  }));

  return (
    <>
      <AdminPageHeader
        title="Zugangsdaten"
        description="Logins fürs Team, verschlüsselt gespeichert. Pro Eintrag legst du fest, wer ihn sehen darf."
      />

      {!configured && (
        <AdminNotice title="Noch kein Schlüssel eingerichtet">
          Auf dem Server fehlt VOLTFM_VAULT_KEY. Ohne ihn lässt sich nichts speichern oder anzeigen. Erzeugen mit{" "}
          <code className="font-mono">openssl rand -base64 32</code>, in die Umgebung des Servers eintragen und die
          Seite neu starten. Den Schlüssel gut aufheben: Ohne ihn sind gespeicherte Passwörter nicht mehr lesbar.
        </AdminNotice>
      )}

      {manage ? (
        <EntityManager
          rows={rows}
          fields={fields}
          saveAction={saveCredential}
          deleteAction={deleteCredential}
          singular="Zugang"
          addLabel="Zugang anlegen"
          emptyText="Noch keine Zugangsdaten gespeichert."
          canCreate={configured}
          createBlockedText="Anlegen geht erst, wenn VOLTFM_VAULT_KEY eingerichtet ist."
        />
      ) : rows.length === 0 ? (
        <p className="well rounded-[var(--radius)] px-6 py-12 text-center text-sm text-muted">
          Für dich ist hier noch nichts freigegeben.
        </p>
      ) : (
        <AdminTable>
          <thead>
            <tr>
              <Th>Zugang</Th>
              <Th className="hidden w-0 sm:table-cell">Sichtbar für</Th>
              <Th className="w-0 text-right">
                <span className="sr-only">Anzeigen</span>
              </Th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id} className={trClass}>
                <Td className="w-full max-w-0">
                  <span className="block font-semibold text-foreground">{row.title}</span>
                  {row.meta && <span className="mt-0.5 block text-xs text-muted">{row.meta}</span>}
                </Td>
                <Td className="hidden sm:table-cell">
                  <StatusBadge color={row.tone}>{row.badge}</StatusBadge>
                </Td>
                <Td className="text-right">{row.actions}</Td>
              </tr>
            ))}
          </tbody>
        </AdminTable>
      )}
    </>
  );
}
