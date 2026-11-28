import "server-only";
import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

/**
 * Verschluesselung fuer Admin → Zugangsdaten.
 *
 * AES-256-GCM mit einem eigenen Schluessel in VOLTFM_VAULT_KEY (32 Byte,
 * base64 oder hex). Bewusst nicht aus BETTER_AUTH_SECRET abgeleitet: Wer das
 * Anmelde-Geheimnis tauscht, soll damit nicht alle Zugaenge verlieren. Ohne
 * Schluessel laesst sich nichts speichern oder anzeigen — die Seite sagt das.
 *
 * Der Schluessel gehoert nur auf den Server, nie in die Datenbank: Wer nur
 * einen Datenbank-Abzug hat, soll mit den Zugaengen nichts anfangen koennen.
 */

const VERSION = "v1";

function vaultKey(): Buffer | null {
  const raw = (process.env.VOLTFM_VAULT_KEY ?? "").trim();
  if (!raw) return null;
  const key = /^[0-9a-f]{64}$/i.test(raw) ? Buffer.from(raw, "hex") : Buffer.from(raw, "base64");
  return key.length === 32 ? key : null;
}

export function vaultConfigured(): boolean {
  return vaultKey() !== null;
}

export class VaultKeyError extends Error {
  constructor() {
    super("VOLTFM_VAULT_KEY fehlt oder ist kein 32-Byte-Schlüssel.");
    this.name = "VaultKeyError";
  }
}

export function encryptSecret(plain: string): string {
  const key = vaultKey();
  if (!key) throw new VaultKeyError();
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const data = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return [VERSION, iv.toString("base64url"), tag.toString("base64url"), data.toString("base64url")].join(":");
}

export function decryptSecret(stored: string): string {
  const key = vaultKey();
  if (!key) throw new VaultKeyError();
  const [version, iv, tag, data] = stored.split(":");
  if (version !== VERSION || !iv || !tag || data === undefined) throw new Error("Unbekanntes Format.");
  const decipher = createDecipheriv("aes-256-gcm", key, Buffer.from(iv, "base64url"));
  decipher.setAuthTag(Buffer.from(tag, "base64url"));
  return Buffer.concat([decipher.update(Buffer.from(data, "base64url")), decipher.final()]).toString("utf8");
}
