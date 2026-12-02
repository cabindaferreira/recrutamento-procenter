"use client";

import { ConfirmDeleteDialog, ConfirmDeleteName } from "@/components/ui/confirm-delete-dialog";
import { fullName } from "../_lib/board-utils";
import type { PendingMove } from "../_hooks/use-board-moves";

interface MoveConfirmDialogProps {
  pending: PendingMove | null;
  onClose: () => void;
  onConfirm: () => void;
}

/** Confirm moves that send an email */
export function MoveConfirmDialog({ pending, onClose, onConfirm }: MoveConfirmDialogProps) {
  const count = pending?.candidates.length ?? 0;
  const many = count > 1;

  return (
    <ConfirmDeleteDialog
      open={pending !== null}
      title={pending ? many ? `Mover ${count} candidatos para ${pending.stage.name}?` : `Mover para ${pending.stage.name}?` : ""}
      description={
        pending && (
          <>
            Mover{" "}
            <ConfirmDeleteName>
              {many ? `${count} candidatos` : fullName(pending.candidates[0])}
            </ConfirmDeleteName>{" "}
            para aqui
            {pending.effects.createsOffer &&
              (many ? " cria um rascunho de proposta para cada um deles" : " cria um rascunho de proposta para ele")}
            {pending.effects.createsOffer && pending.effects.sendsAssessment && " e"}
            {pending.effects.sendsAssessment &&
              (many
                ? " envia a cada um deles por email a avaliação desta etapa"
                : " envia-lhe por email a avaliação desta etapa")}
            . Não pode anular o email.
          </>
        )
      }
      confirmLabel="Mover"
      pendingLabel="A mover"
      confirmClassName="bg-theme hover:bg-theme-hover"
      onClose={onClose}
      onConfirm={onConfirm}
    />
  );
}
