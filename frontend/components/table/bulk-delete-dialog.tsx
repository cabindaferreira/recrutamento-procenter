"use client";

import { useState } from "react";

import { ConfirmDeleteDialog, ConfirmDeleteName } from "@/components/ui/confirm-delete-dialog";
import { Input } from "@/components/ui/input";

type BulkDeleteDialogProps = {
  isOpen: boolean;
  label: string;
  /** Plural form of `label`; defaults to `${label}s`. */
  labelPlural?: string;
  count: number;
  isPending?: boolean;
  isAllMatching?: boolean;
  /** Type the count to confirm a bulk delete */
  requireTypedCount?: boolean;
  /** Extra content under the description */
  children?: React.ReactNode;
  onClose: () => void;
  onConfirm: () => void;
};

export function BulkDeleteDialog({
  isOpen,
  label,
  labelPlural,
  count,
  isPending,
  isAllMatching,
  requireTypedCount = false,
  children,
  onClose,
  onConfirm,
}: BulkDeleteDialogProps) {
  const [typed, setTyped] = useState("");
  // Reset when opened
  const [wasOpen, setWasOpen] = useState(isOpen);
  if (wasOpen !== isOpen) {
    setWasOpen(isOpen);
    if (!isOpen) setTyped("");
  }

  const pluralLabel = count === 1 ? label : (labelPlural ?? `${label}s`);
  const subject = isAllMatching
    ? `${count} ${pluralLabel} correspondentes ao filtro`
    : `${count} ${pluralLabel}`;

  return (
    <ConfirmDeleteDialog
      open={isOpen}
      title={`Eliminar ${subject}?`}
      description={
        <>
          Vai eliminar <ConfirmDeleteName>{subject}</ConfirmDeleteName>. Esta ação
          é permanente e não pode ser anulada.
        </>
      }
      isPending={isPending}
      confirmDisabled={requireTypedCount && typed.trim() !== String(count)}
      onClose={onClose}
      onConfirm={onConfirm}
    >
      {children}
      {requireTypedCount && (
        <div className="space-y-1.5">
          <label
            htmlFor="bulk-delete-count"
            className="text-sm text-slate-600 dark:text-neutral-400"
          >
            Escreva <ConfirmDeleteName>{count}</ConfirmDeleteName> para confirmar
          </label>
          <Input
            id="bulk-delete-count"
            inputMode="numeric"
            autoComplete="off"
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
          />
        </div>
      )}
    </ConfirmDeleteDialog>
  );
}
