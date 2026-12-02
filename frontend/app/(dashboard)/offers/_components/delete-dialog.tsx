"use client";

import { ConfirmDeleteDialog, ConfirmDeleteName } from "@/components/ui/confirm-delete-dialog";
import type { OfferWithRelations } from "@/types";
import { getCandidateName } from "../_lib/offer-utils";

interface OfferDeleteDialogProps {
  offer: OfferWithRelations | null;
  isOpen: boolean;
  isPending: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

export function OfferDeleteDialog({
  offer,
  isOpen,
  isPending,
  onClose,
  onConfirm,
}: OfferDeleteDialogProps) {
  const candidateName = offer ? getCandidateName(offer) : "";

  return (
    <ConfirmDeleteDialog
      open={isOpen}
      title="Eliminar esta proposta?"
      description={
        <>
          A proposta para <ConfirmDeleteName>{candidateName}</ConfirmDeleteName>{" "}
          será eliminada permanentemente. Esta ação não pode ser anulada.
        </>
      }
      isPending={isPending}
      onClose={onClose}
      onConfirm={onConfirm}
    />
  );
}
