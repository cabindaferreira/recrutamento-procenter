"use client";

import { ConfirmDeleteDialog, ConfirmDeleteName } from "@/components/ui/confirm-delete-dialog";
import type { Question } from "../../_lib/assessment-builder-types";

/** Confirm before deleting a question */
export function DeleteQuestionDialog({
  question,
  number,
  onCancel,
  onConfirm,
}: {
  /** Question to delete, or null */
  question: Question | null;
  number: number;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const title = question?.title.trim();

  return (
    <ConfirmDeleteDialog
      open={question !== null}
      title={`Eliminar pergunta ${number}?`}
      description={
        <>
          {title ? (
            <>
              <ConfirmDeleteName>{title}</ConfirmDeleteName> e as suas respostas
            </>
          ) : (
            "Esta pergunta e as suas respostas"
          )}{" "}
          serão removidas da avaliação. Nada é eliminado definitivamente até guardar.
        </>
      }
      onClose={onCancel}
      onConfirm={onConfirm}
    />
  );
}
