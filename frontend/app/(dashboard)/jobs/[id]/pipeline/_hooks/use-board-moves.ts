"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  boardKey,
  useBulkMoveCandidates,
  useMoveCandidateStage,
} from "@/hooks/queries/use-candidates";
import type { BoardCandidate, PipelineStage, StageAutomationFlags } from "@/types";
import {
  fullName,
  groupByStage,
  hasEffects,
  moveCard,
  moveEffects,
  stageKeyOf,
  type MoveEffects,
} from "../_lib/board-utils";

type Board = { data: BoardCandidate[] };

/** Move waiting for confirm */
export interface PendingMove {
  kind: "single" | "bulk";
  candidates: BoardCandidate[];
  stage: PipelineStage;
  /** Slot in the column. Bulk moves go to the top */
  index: number;
  effects: MoveEffects;
}

interface Options {
  /** Called after a bulk move */
  onBulkMoved?: () => void;
}

function showAutomationToasts(automation: StageAutomationFlags | undefined) {
  if (automation?.assessmentInvite === "skipped_active_invite") {
    toast.message("Convite de avaliação já ativo");
  } else if (automation?.assessmentInvite === "sent") {
    toast.success("Convite de avaliação enviado");
  }
  if (automation?.assignmentInvite === "sent") {
    toast.success("Trabalho enviado");
  } else if (automation?.assignmentInvite === "skipped_active_invite") {
    toast.message("Já têm este trabalho");
  } else if (automation?.assignmentInvite === "failed") {
    toast.error("Não foi possível enviar o trabalho");
  }
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** Move cards with optimistic update, undo and confirm */
export function useBoardMoves(
  jobId: number,
  stages: PipelineStage[],
  assessmentStageIds: ReadonlySet<number>,
  options: Options = {},
) {
  const queryClient = useQueryClient();
  const moveStage = useMoveCandidateStage();
  const bulkMove = useBulkMoveCandidates();
  const [movingIds, setMovingIds] = useState<ReadonlySet<number>>(new Set());
  const [pending, setPending] = useState<PendingMove | null>(null);
  // Latest value for the undo toast
  const runMoveRef = useRef<(id: number, stageId: number, index: number, undoable: boolean) => void>(
    () => {},
  );
  const onBulkMovedRef = useRef(options.onBulkMoved);
  useEffect(() => {
    onBulkMovedRef.current = options.onBulkMoved;
  }, [options.onBulkMoved]);

  const setMoving = (ids: number[], on: boolean) =>
    setMovingIds((prev) => {
      const next = new Set(prev);
      for (const id of ids) {
        if (on) next.add(id);
        else next.delete(id);
      }
      return next;
    });

  const settle = useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: boardKey(jobId) });
    void queryClient.invalidateQueries({ queryKey: ["candidates"] });
  }, [queryClient, jobId]);

  const runMove = useCallback(
    (candidateId: number, toStageId: number, index: number, undoable: boolean) => {
      const key = boardKey(jobId);
      const before = queryClient.getQueryData<Board>(key);
      const card = before?.data.find((c) => c.id === candidateId);
      const stage = stages.find((s) => s.id === toStageId);
      if (!before || !card || !stage) return;

      const fromStageId = stageKeyOf(card);
      const fromIndex = (groupByStage(before.data).get(fromStageId) ?? []).findIndex(
        (c) => c.id === candidateId,
      );

      const next = moveCard(before.data, candidateId, toStageId, index);
      if (next === before.data) return;
      const position = (groupByStage(next).get(toStageId) ?? []).findIndex(
        (c) => c.id === candidateId,
      );
      const crossesStage = fromStageId !== toStageId;
      const effects = moveEffects(stage, assessmentStageIds);

      void queryClient.cancelQueries({ queryKey: key });
      queryClient.setQueryData<Board>(key, { data: next });
      setMoving([candidateId], true);

      moveStage.mutate(
        { id: candidateId, newStageId: toStageId, position },
        {
          onSuccess: (res) => {
            showAutomationToasts(res.stageAutomation);
            if (!crossesStage) return;
            const label = `${fullName(card)} movido para ${stage.name}`;
            // No undo once an email is sent
            if (undoable && !hasEffects(effects) && fromStageId !== -1) {
              toast.success(label, {
                action: {
                  label: "Anular",
                  onClick: () => runMoveRef.current(candidateId, fromStageId, fromIndex, false),
                },
              });
            } else {
              toast.success(label);
            }
          },
          onError: (error) => {
            queryClient.setQueryData<Board>(key, before);
            toast.error(error.message || "Não foi possível mover o candidato. Tente novamente.");
          },
          onSettled: () => {
            setMoving([candidateId], false);
            settle();
          },
        },
      );
    },
    [jobId, stages, assessmentStageIds, queryClient, moveStage, settle],
  );
  useEffect(() => {
    runMoveRef.current = runMove;
  }, [runMove]);

  const runBulk = useCallback(
    (candidateIds: number[], toStageId: number) => {
      const key = boardKey(jobId);
      const before = queryClient.getQueryData<Board>(key);
      const stage = stages.find((s) => s.id === toStageId);
      if (!before || !stage) return;

      // Last first to keep the order
      let next = before.data;
      for (const id of [...candidateIds].reverse()) next = moveCard(next, id, toStageId, 0);

      void queryClient.cancelQueries({ queryKey: key });
      queryClient.setQueryData<Board>(key, { data: next });
      setMoving(candidateIds, true);

      bulkMove.mutate(
        { candidateIds, newStageId: toStageId },
        {
          onSuccess: ({ data }) => {
            if (data.moved.length > 0) {
              toast.success(`${plural(data.moved.length, "candidato", "candidatos")} movido${data.moved.length === 1 ? "" : "s"} para ${stage.name}`);
            }
            if (data.failed.length > 0) {
              toast.error(`Não foi possível mover ${plural(data.failed.length, "candidato", "candidatos")}`);
            }
            if (data.assessmentInvitesSent > 0) {
              toast.success(`Avaliação enviada a ${plural(data.assessmentInvitesSent, "candidato", "candidatos")}`);
            }
            if (data.assessmentInvitesSkipped > 0) {
              toast.message(`A avaliação já tinha sido enviada a ${plural(data.assessmentInvitesSkipped, "candidato", "candidatos")}`);
            }
            if (data.assignmentInvitesSent > 0) {
              toast.success(`Trabalho enviado a ${plural(data.assignmentInvitesSent, "candidato", "candidatos")}`);
            }
            if (data.assignmentInvitesSkipped > 0) {
              toast.message(`O trabalho já tinha sido enviado a ${plural(data.assignmentInvitesSkipped, "candidato", "candidatos")}`);
            }
            if (data.assignmentInvitesFailed > 0) {
              toast.error(`Trabalho não enviado a ${plural(data.assignmentInvitesFailed, "candidato", "candidatos")}`);
            }
            onBulkMovedRef.current?.();
          },
          onError: (error) => {
            queryClient.setQueryData<Board>(key, before);
            toast.error(error.message || "Não foi possível mover os candidatos. Tente novamente.");
          },
          onSettled: () => {
            setMoving(candidateIds, false);
            settle();
          },
        },
      );
    },
    [jobId, stages, queryClient, bulkMove, settle],
  );

  /** Move one card. Confirm first if needed */
  const requestMove = useCallback(
    (candidateId: number, toStageId: number, index: number) => {
      if (movingIds.has(candidateId)) return;
      const board = queryClient.getQueryData<Board>(boardKey(jobId));
      const candidate = board?.data.find((c) => c.id === candidateId);
      const stage = stages.find((s) => s.id === toStageId);
      if (!candidate || !stage) return;

      const effects = moveEffects(stage, assessmentStageIds);
      if (stageKeyOf(candidate) !== toStageId && hasEffects(effects)) {
        setPending({ kind: "single", candidates: [candidate], stage, index, effects });
        return;
      }
      runMove(candidateId, toStageId, index, true);
    },
    [movingIds, queryClient, jobId, stages, assessmentStageIds, runMove],
  );

  /** Move many cards to the top of a stage */
  const requestBulkMove = useCallback(
    (candidateIds: number[], toStageId: number) => {
      const board = queryClient.getQueryData<Board>(boardKey(jobId));
      const stage = stages.find((s) => s.id === toStageId);
      if (!board || !stage) return;

      const byId = new Map(board.data.map((c) => [c.id, c]));
      const candidates = candidateIds
        .map((id) => byId.get(id))
        .filter((c): c is BoardCandidate => !!c && stageKeyOf(c) !== toStageId && !movingIds.has(c.id));
      if (candidates.length === 0) {
        toast.message(`Já em ${stage.name}`);
        return;
      }

      const effects = moveEffects(stage, assessmentStageIds);
      if (hasEffects(effects)) {
        setPending({ kind: "bulk", candidates, stage, index: 0, effects });
        return;
      }
      runBulk(candidates.map((c) => c.id), toStageId);
    },
    [queryClient, jobId, stages, assessmentStageIds, movingIds, runBulk],
  );

  const confirmPending = useCallback(() => {
    if (!pending) return;
    if (pending.kind === "bulk") {
      runBulk(pending.candidates.map((c) => c.id), pending.stage.id);
    } else {
      runMove(pending.candidates[0].id, pending.stage.id, pending.index, false);
    }
    setPending(null);
  }, [pending, runMove, runBulk]);

  const cancelPending = useCallback(() => setPending(null), []);

  return { movingIds, pending, requestMove, requestBulkMove, confirmPending, cancelPending };
}
