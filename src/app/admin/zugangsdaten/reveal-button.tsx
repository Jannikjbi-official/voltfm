"use client";

import { useEffect, useState, useTransition } from "react";
import { Button, Popover } from "@heroui/react";
import { Icon, EyeIcon, CopyIcon, CheckIcon } from "@/lib/icons";
import { revealCredential, type RevealResult } from "./actions";

/** Nach dieser Zeit verschwindet das Passwort wieder vom Bildschirm. */
const HIDE_AFTER_MS = 30_000;

/**
 * "Anzeigen": holt Passwort und Notiz erst auf Knopfdruck vom Server und
 * zeigt sie in einem kleinen Fenster. Nach 30 Sekunden oder beim Schliessen
 * ist der Klartext wieder weg — auch aus dem Zustand der Seite.
 */
export function RevealButton({ id, title }: { id: string; title: string }) {
  const [open, setOpen] = useState(false);
  const [result, setResult] = useState<RevealResult | null>(null);
  const [copied, setCopied] = useState(false);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    if (!open) return;
    const timer = setTimeout(() => setOpen(false), HIDE_AFTER_MS);
    return () => clearTimeout(timer);
  }, [open, result]);

  function onOpenChange(next: boolean) {
    setOpen(next);
    if (next) {
      setResult(null);
      setCopied(false);
      startTransition(async () => setResult(await revealCredential(id)));
    } else {
      setResult(null);
    }
  }

  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <Popover isOpen={open} onOpenChange={onOpenChange}>
      <Button size="sm" variant="ghost" isIconOnly aria-label={`Passwort von ${title} anzeigen`}>
        <Icon icon={EyeIcon} />
      </Button>
      <Popover.Content placement="bottom end" className="w-[min(22rem,90vw)]">
        <Popover.Dialog aria-label={`Zugang ${title}`} className="flex flex-col gap-3 p-3 text-left">
          {pending || !result ? (
            <p className="text-sm text-muted">Wird entschlüsselt …</p>
          ) : result.status === "error" ? (
            <p className="text-sm text-danger">{result.message}</p>
          ) : (
            <>
              <div>
                <p className="font-meta text-muted">passwort</p>
                <div className="mt-1 flex items-center gap-2">
                  <code className="display-panel min-w-0 flex-1 rounded-[var(--radius)] px-3 py-2 font-mono text-sm break-all text-display-foreground select-all">
                    {result.secret}
                  </code>
                  <Button
                    size="sm"
                    variant="secondary"
                    isIconOnly
                    aria-label="Passwort kopieren"
                    onPress={() => void copy(result.secret)}
                  >
                    <Icon icon={copied ? CheckIcon : CopyIcon} />
                  </Button>
                </div>
              </div>
              {result.notes && (
                <div>
                  <p className="font-meta text-muted">notiz</p>
                  <p className="mt-1 text-sm whitespace-pre-line break-words text-foreground">{result.notes}</p>
                </div>
              )}
              <p className="text-xs text-muted">Verschwindet nach 30 Sekunden wieder.</p>
            </>
          )}
        </Popover.Dialog>
      </Popover.Content>
    </Popover>
  );
}
