"use client";

import { RowDeleteButton, RowEditButton } from "@/components/table/row-actions";
import { TableRow, TableCell } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { BulkSelectRowCell } from "@/components/table/bulk-selection";
import type { Candidate } from "@/types";
import { splitSnippet } from "../_lib/candidate-utils";
import { timeAgo } from "@/lib/format";
import { useIsManager } from "@/hooks/use-role";
import { ScoreBadge } from "@/components/score-badge";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowTurnBackwardIcon, CancelCircleIcon, CoPresentIcon, PinIcon, StarIcon, ViewIcon, ViewOffSlashIcon } from "@hugeicons/core-free-icons";
import { toast } from "sonner";
import { useSetCandidateMarks, useUnrejectCandidate } from "@/hooks/queries/use-candidates";
import { formatDate } from "@/lib/format";

/** Procenter: a small round toggle (pin / favourite) that does not open the row. */
function MarkToggle({
  on,
  label,
  offLabel,
  icon,
  onCls,
  disabled,
  onToggle,
  noFill,
}: {
  on: boolean;
  label: string;
  offLabel: string;
  icon: typeof PinIcon;
  onCls: string;
  disabled: boolean;
  onToggle: () => void;
  noFill?: boolean;
}) {
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={on ? offLabel : label}
      title={on ? offLabel : label}
      disabled={disabled}
      onClick={(e) => {
        e.stopPropagation();
        onToggle();
      }}
      className={`flex size-7 shrink-0 items-center justify-center rounded-full transition-colors disabled:cursor-default ${
        on ? onCls : "cursor-pointer text-slate-300 hover:bg-slate-100 hover:text-slate-500 dark:text-neutral-600 dark:hover:bg-neutral-800"
      }`}
    >
      <HugeiconsIcon icon={icon} className={`size-4 ${on && !noFill ? "fill-current" : ""}`} strokeWidth={on && noFill ? 2.4 : 1.9} />
    </button>
  );
}

interface CandidateTableRowProps {
  candidate: Candidate;
  onRowClick: (candidate: Candidate) => void;
  onEdit: (candidate: Candidate) => void;
  onDelete: (candidate: Candidate) => void;
  isSelected: boolean;
  onSelectedChange: (checked: boolean) => void;
}

export function CandidateTableRow({
  candidate,
  onRowClick,
  onEdit,
  onDelete,
  isSelected,
  onSelectedChange,
}: CandidateTableRowProps) {
  const isManager = useIsManager();
  const marks = useSetCandidateMarks();
  const unreject = useUnrejectCandidate();
  const seen = !!candidate.viewedAt;
  // "Novo" only for applications sent in the last hour; older unopened ones say "Não visto".
  const isNew = !seen && Date.now() - new Date(candidate.appliedAt).getTime() < 60 * 60 * 1000;
  const pinned = !!candidate.pinned;
  const favorite = !!candidate.favorite;
  const interviewed = !!candidate.interviewedAt;
  const rejected = candidate.status === "rejected";
  const setMark = (m: { pinned?: boolean; favorite?: boolean; interviewed?: boolean }) =>
    marks.mutate(
      { id: candidate.id, marks: m },
      { onError: () => toast.error("Não foi possível guardar a alteração") },
    );
  const reevaluate = () =>
    unreject.mutate(candidate.id, {
      onSuccess: () => toast.success(`${candidate.firstName} voltou a ser avaliado(a) e está de novo no pipeline`),
      onError: (error) => toast.error(error.message || "Não foi possível reavaliar o candidato"),
    });
  return (
    <TableRow
      data-state={isSelected ? "selected" : undefined}
      className={`${pinned ? "bg-theme/[0.04] " : ""}${rejected ? "opacity-75 " : ""}border-b border-slate-300 dark:border-neutral-700 last:border-0 font-medium cursor-pointer hover:bg-slate-50 dark:hover:bg-neutral-800/50 transition-colors`}
      onClick={() => onRowClick(candidate)}
    >
      <BulkSelectRowCell
        checked={isSelected}
        onCheckedChange={onSelectedChange}
      />
      <TableCell className="h-12 whitespace-nowrap py-0 pl-2 pr-0 text-sm font-semibold tabular-nums text-slate-500 dark:text-neutral-400">
        {candidate.number ? `#${candidate.number}` : "—"}
      </TableCell>
      <TableCell
        className={`px-6 text-slate-900 dark:text-neutral-100 font-medium ${
          candidate.cvSnippet ? "py-2" : "h-12 py-0"
        }`}
      >
        <div className="flex items-center gap-1">
          <MarkToggle
            on={pinned}
            label="Fixar no topo"
            offLabel="Desafixar"
            icon={PinIcon}
            onCls="cursor-pointer text-theme hover:bg-theme/10"
            disabled={!isManager || marks.isPending}
            onToggle={() => setMark({ pinned: !pinned })}
          />
          <MarkToggle
            on={favorite}
            label="Adicionar aos favoritos"
            offLabel="Remover dos favoritos"
            icon={StarIcon}
            onCls="cursor-pointer text-amber-500 hover:bg-amber-50 dark:hover:bg-amber-950/40"
            disabled={!isManager || marks.isPending}
            onToggle={() => setMark({ favorite: !favorite })}
          />
          <MarkToggle
            on={interviewed}
            label="Marcar como entrevistado"
            offLabel="Tirar a marca de entrevistado"
            icon={CoPresentIcon}
            onCls="cursor-pointer text-emerald-600 hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-950/40"
            disabled={!isManager || marks.isPending}
            onToggle={() => setMark({ interviewed: !interviewed })}
            noFill
          />
          <span className={`ml-1 truncate ${seen ? "" : "font-bold"}`}>
            {candidate.firstName} {candidate.lastName}
          </span>
          {interviewed && (
            <span
              className="ml-1 inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400"
              title={`Entrevistado${candidate.interviewedByName ? ` (marcado por ${candidate.interviewedByName})` : ""} em ${formatDate(candidate.interviewedAt!)}`}
            >
              <HugeiconsIcon icon={CoPresentIcon} className="size-3" strokeWidth={2} />
              Entrevistado
            </span>
          )}
          {seen ? (
            <span
              className="ml-1 inline-flex shrink-0 items-center text-slate-400 dark:text-neutral-500"
              title={`Visto${candidate.viewedByName ? ` por ${candidate.viewedByName}` : ""} em ${formatDate(candidate.viewedAt!)}`}
              aria-label="Visto"
            >
              <HugeiconsIcon icon={ViewIcon} className="size-4" strokeWidth={1.9} />
            </span>
          ) : isNew ? (
            <span
              className="ml-1 inline-flex shrink-0 items-center gap-1 rounded-full bg-theme/10 px-2 py-0.5 text-[11px] font-semibold text-theme"
              title="Submetida há menos de uma hora e ainda ninguém a abriu"
            >
              <span className="size-1.5 rounded-full bg-theme" aria-hidden />
              Novo
            </span>
          ) : (
            <span
              className="ml-1 inline-flex shrink-0 items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600 dark:bg-neutral-800 dark:text-neutral-300"
              title="Ainda ninguém abriu esta candidatura"
            >
              <HugeiconsIcon icon={ViewOffSlashIcon} className="size-3" strokeWidth={2} />
              Não visto
            </span>
          )}
        </div>
        {candidate.cvSnippet && (
          <p
            className="mt-0.5 max-w-md truncate text-xs font-normal text-slate-500 dark:text-neutral-400"
            title="Encontrado no CV"
          >
            {splitSnippet(candidate.cvSnippet).map((part, index) =>
              part.match ? (
                <mark
                  key={index}
                  className="rounded-sm bg-amber-100 px-0.5 text-slate-900 dark:bg-amber-900/50 dark:text-neutral-100"
                >
                  {part.text}
                </mark>
              ) : (
                <span key={index}>{part.text}</span>
              ),
            )}
          </p>
        )}
      </TableCell>
      <TableCell className="h-12 px-6 py-0">
        {candidate.status === "rejected" ? (
          <span className="inline-flex items-center whitespace-nowrap">
          <Badge className="gap-1 bg-red-50 dark:bg-red-950/30 text-red-500 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 border-none shadow-none font-medium px-2 py-0.5 rounded-full text-[13px]">
            <HugeiconsIcon icon={CancelCircleIcon} className="size-3.5" strokeWidth={2} />
            Rejeitado
          </Badge>
          {isManager && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                reevaluate();
              }}
              disabled={unreject.isPending}
              title="Tirar a rejeição e voltar a avaliar este candidato"
              className="ml-2 inline-flex h-7 cursor-pointer items-center gap-1 rounded-full border border-emerald-300 px-2.5 text-[13px] font-medium text-emerald-700 hover:bg-emerald-50 disabled:opacity-60 dark:border-emerald-800 dark:text-emerald-400 dark:hover:bg-emerald-950/40"
            >
              <HugeiconsIcon icon={ArrowTurnBackwardIcon} className="size-3.5" strokeWidth={2} />
              Reavaliar
            </button>
          )}
          </span>
        ) : candidate.stageName ? (
          <Badge className="bg-slate-100 dark:bg-neutral-800 text-slate-800 dark:text-neutral-200 hover:bg-slate-100 dark:hover:bg-neutral-800 border-none shadow-none font-medium px-2 py-0.5 rounded-full text-[13px]">
            {candidate.stageName}
          </Badge>
        ) : (
          <span className="text-slate-500">—</span>
        )}
      </TableCell>
      <TableCell className="h-12 px-6 py-0 text-slate-800 dark:text-neutral-200 font-normal">
        {candidate.jobTitle ?? "—"}
      </TableCell>
      <TableCell className="h-12 px-6 py-0">
        <ScoreBadge
          total={candidate.totalScore}
          scoredParts={candidate.scoredParts}
          weightedParts={candidate.weightedParts}
          knockedOut={candidate.knockedOut}
          assessmentPassed={candidate.assessmentPassed}
          assessmentExpired={candidate.assessmentExpired}
        />
      </TableCell>
      <TableCell className="h-12 px-6 py-0 text-slate-800 dark:text-neutral-200 font-normal">
        {timeAgo(candidate.appliedAt)}
      </TableCell>
      <TableCell
        className="h-12 px-6 py-0"
        onClick={(e) => e.stopPropagation()}
      >
        {isManager && (
          <div className="flex items-center justify-end gap-2">
            <RowEditButton onClick={() => onEdit(candidate)} />
            <RowDeleteButton onClick={() => onDelete(candidate)} />
          </div>
        )}
      </TableCell>
    </TableRow>
  );
}
