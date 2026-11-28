import type { VaultLevel } from "@/types/content";

/**
 * Sichtbarkeit eines Zugangs: ab welcher Rolle er zu sehen ist. Die Stufen
 * bauen aufeinander auf — wer Inhaber ist, sieht auch alles fuer Admins und
 * Redaktion. Ohne `server-only`, damit das Formular die Liste kennt.
 */
export const VAULT_LEVELS: { value: VaultLevel; label: string; hint: string }[] = [
  { value: "editor", label: "Redaktion und höher", hint: "Redaktion, Admins und Inhaber" },
  { value: "admin", label: "Admins und Inhaber", hint: "Admins und Inhaber" },
  { value: "owner", label: "Nur Inhaber", hint: "Nur Inhaber" },
];

const RANK: Record<string, number> = { user: 0, editor: 1, admin: 2, owner: 3 };

export function isVaultLevel(value: unknown): value is VaultLevel {
  return value === "editor" || value === "admin" || value === "owner";
}

/** Die hoechste Stufe unter den Rollen eines Benutzers. */
export function roleRank(roles: string[]): number {
  return Math.max(0, ...roles.map((role) => RANK[role] ?? 0));
}

/** Darf jemand mit diesen Rollen einen Zugang dieser Stufe sehen? */
export function rolesSeeLevel(roles: string[], level: VaultLevel): boolean {
  return roleRank(roles) >= RANK[level];
}

export function vaultLevelLabel(level: VaultLevel): string {
  return VAULT_LEVELS.find((entry) => entry.value === level)?.label ?? level;
}
