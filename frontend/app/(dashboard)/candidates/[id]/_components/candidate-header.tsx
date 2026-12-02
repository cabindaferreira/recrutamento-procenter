"use client";

import { HugeiconsIcon } from "@hugeicons/react";
import {
  Cancel01Icon,
  CallIcon,
  Mail01Icon,
  Clock01Icon,
  Edit02Icon,
  File01Icon,
  ArrowTurnBackwardIcon,
  ArrowLeft01Icon,
  ArrowRight01Icon,
  PinIcon,
  StarIcon,
  CoPresentIcon,
  ViewIcon,
  ViewOffSlashIcon,
} from "@hugeicons/core-free-icons";
import { toast } from "sonner";
import { useSetCandidateMarks, useUnrejectCandidate } from "@/hooks/queries/use-candidates";
import { Badge } from "@/components/ui/badge";
import { ScoreBadge } from "@/components/score-badge";
import { RowDeleteButton } from "@/components/table/row-actions";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CANDIDATE_STATUS_LABELS, OFFER_STATUS_LABELS, OFFER_STATUS_STYLES } from "./constants";
import { formatDate } from "@/lib/format";
import { TestBookingLine } from "./test-booking-line";
import { useIsManager } from "@/hooks/use-role";
import type { useMoveCandidateStage } from "@/hooks/queries/use-candidates";
import type { CandidateDetail, Offer, PipelineStage } from "@/types";

interface CandidateHeaderProps {
  candidate: CandidateDetail;
  offer: Offer | null;
  pipelineStages: PipelineStage[];
  selectedStageId: string;
  effectiveSelectedStageId: string;
  hasStageChange: boolean;
  moveStageMutation: ReturnType<typeof useMoveCandidateStage>;
  onStageChange: (value: string) => void;
  onCancelStageChange: () => void;
  onSaveStageChange: () => void;
  onViewCv: () => void;
  /** Opens the Scores tab. */
  onViewScores?: () => void;
  onClose: () => void;
  onEdit: () => void;
  onDelete: () => void;
  /** Procenter: where this candidate sits in the list, with Anterior / Seguinte. */
  nav?: { position: number; total: number; onPrev?: (() => void) | undefined; onNext?: (() => void) | undefined };
}

export function CandidateHeader({
  candidate,
  offer,
  pipelineStages,
  selectedStageId,
  effectiveSelectedStageId,
  hasStageChange,
  moveStageMutation,
  onStageChange,
  onCancelStageChange,
  onSaveStageChange,
  onViewCv,
  onViewScores,
  onClose,
  onEdit,
  onDelete,
  nav,
}: CandidateHeaderProps) {
  const isManager = useIsManager();
  const marks = useSetCandidateMarks();
  const unreject = useUnrejectCandidate();
  const pinned = !!candidate.pinned;
  const favorite = !!candidate.favorite;
  const interviewed = !!candidate.interviewedAt;
  const setMark = (m: { pinned?: boolean; favorite?: boolean; seen?: boolean; interviewed?: boolean }, done: string) =>
    marks.mutate(
      { id: candidate.id, marks: m },
      {
        onSuccess: () => toast.success(done),
        onError: () => toast.error("Não foi possível guardar a alteração"),
      },
    );
  const reevaluate = () =>
    unreject.mutate(candidate.id, {
      onSuccess: () => toast.success(`${candidate.firstName} voltou a ser avaliado(a) e está de novo no pipeline`),
      onError: (error) => toast.error(error.message || "Não foi possível reavaliar o candidato"),
    });
  const markBtn = (on: boolean, onCls: string) =>
    `h-9 gap-2 px-3.5 text-sm ${on ? onCls : ""}`;
  const offerStyle = offer
    ? (OFFER_STATUS_STYLES[offer.status] ?? OFFER_STATUS_STYLES.draft)
    : null;
  const selectedStage = pipelineStages.find(
    (stage) => String(stage.id) === effectiveSelectedStageId,
  );
  const stageItems = pipelineStages.map((stage) => ({
    value: String(stage.id),
    label: stage.name,
  }));
  const selectedStageName =
    selectedStage?.name ?? candidate.stageName ?? "Selecionar etapa";

  return (
    <div className="shrink-0 border-b border-slate-200 bg-white dark:border-neutral-800 dark:bg-neutral-950">
      {nav && (
        <div className="flex items-center justify-between gap-2 border-b border-slate-100 px-4 py-2 sm:px-6 dark:border-neutral-800">
          <Button
            variant="cancel"
            onClick={nav.onPrev}
            disabled={!nav.onPrev}
            title="Candidato anterior (tecla ←)"
            className="h-8 gap-1.5 px-3 text-sm"
          >
            <HugeiconsIcon icon={ArrowLeft01Icon} className="size-4" strokeWidth={2} />
            Anterior
          </Button>
          <span className="text-sm font-medium tabular-nums text-slate-500 dark:text-neutral-400">
            Candidato {nav.position} de {nav.total}
          </span>
          <Button
            variant="cancel"
            onClick={nav.onNext}
            disabled={!nav.onNext}
            title="Candidato seguinte (tecla →)"
            className="h-8 gap-1.5 px-3 text-sm"
          >
            Seguinte
            <HugeiconsIcon icon={ArrowRight01Icon} className="size-4" strokeWidth={2} />
          </Button>
        </div>
      )}
      <div className="px-4 py-4 sm:px-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0">
            <h1 className="flex min-w-0 items-center gap-2 text-2xl font-bold leading-tight text-slate-950 dark:text-neutral-50">
              {pinned && (
                <HugeiconsIcon icon={PinIcon} className="size-5 shrink-0 fill-current text-theme" aria-label="Fixado" />
              )}
              {favorite && (
                <HugeiconsIcon icon={StarIcon} className="size-5 shrink-0 fill-current text-amber-500" aria-label="Favorito" />
              )}
              {candidate.number ? (
                <span className="shrink-0 rounded-md bg-slate-100 px-2 py-0.5 text-base font-semibold tabular-nums text-slate-600 dark:bg-neutral-800 dark:text-neutral-300">
                  #{candidate.number}
                </span>
              ) : null}
              <span className="truncate">
                {candidate.firstName} {candidate.lastName}
              </span>
            </h1>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-sm font-medium text-slate-500 dark:text-neutral-400">
              <span className="truncate">
                {candidate.jobTitle ?? "Vaga desconhecida"}
              </span>
              <Badge
                className={`rounded-md border-none px-2.5 py-0.5 text-xs font-bold uppercase tracking-wider shadow-none ${
                  candidate.status === "active"
                    ? "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/30 dark:text-emerald-400"
                    : candidate.status === "rejected"
                      ? "bg-red-50 text-red-600 dark:bg-red-950/30 dark:text-red-400"
                      : candidate.status === "offered"
                        ? "bg-blue-50 text-blue-600 dark:bg-blue-950/30 dark:text-blue-400"
                        : candidate.status === "hired"
                          ? "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/30 dark:text-emerald-400"
                          : "bg-slate-100 text-slate-500 dark:bg-neutral-800 dark:text-neutral-400"
                }`}
              >
                {CANDIDATE_STATUS_LABELS[candidate.status] ?? candidate.status}
              </Badge>
              <button
                type="button"
                onClick={onViewScores}
                disabled={!onViewScores}
                title="Ver o detalhe da pontuação"
                className="cursor-pointer rounded-md disabled:cursor-default"
              >
                <ScoreBadge
                  size="full"
                  total={candidate.totalScore}
                  scoredParts={candidate.scoredParts}
                  weightedParts={candidate.weightedParts}
                  knockedOut={candidate.knockedOut}
                  assessmentPassed={candidate.assessmentPassed}
                  assessmentExpired={candidate.assessmentExpired}
                />
              </button>
              {offer && (
                <Badge
                  className={`${offerStyle?.bg} ${offerStyle?.text} rounded-md border-none px-2.5 py-0.5 text-xs font-bold uppercase tracking-wider shadow-none`}
                >
                  Proposta {OFFER_STATUS_LABELS[offer.status] ?? offer.status}
                </Badge>
              )}
            </div>

            <div className="mt-2 flex flex-wrap gap-x-5 gap-y-2 text-sm text-slate-600 dark:text-neutral-300">
              <a
                href={`mailto:${candidate.email}`}
                className="inline-flex min-w-0 items-center gap-2 font-medium hover:text-[var(--theme-color)]"
              >
                <HugeiconsIcon
                  icon={Mail01Icon}
                  className="size-5 shrink-0 text-theme dark:text-primary"
                />
                <span className="truncate">{candidate.email}</span>
              </a>
              <div className="inline-flex items-center gap-2 font-medium">
                <HugeiconsIcon
                  icon={CallIcon}
                  className="size-5 shrink-0 text-theme dark:text-primary"
                />
                <span>{candidate.phone ?? "Sem telefone"}</span>
              </div>
              <div className="inline-flex items-center gap-2 font-medium">
                <HugeiconsIcon
                  icon={Clock01Icon}
                  className="size-5 shrink-0 text-theme dark:text-primary"
                />
                <span>Candidatou-se em {formatDate(candidate.appliedAt)}</span>
              </div>
              <TestBookingLine candidateId={candidate.id} />
              {interviewed && (
                <div className="inline-flex items-center gap-2 font-medium text-emerald-700 dark:text-emerald-400">
                  <HugeiconsIcon icon={CoPresentIcon} className="size-5 shrink-0" />
                  <span>
                    Entrevistado em {formatDate(candidate.interviewedAt!)}
                    {candidate.interviewedByName ? ` (marcado por ${candidate.interviewedByName})` : ""}
                  </span>
                </div>
              )}
              <div className="inline-flex items-center gap-2 font-medium">
                <HugeiconsIcon
                  icon={candidate.viewedAt ? ViewIcon : ViewOffSlashIcon}
                  className="size-5 shrink-0 text-theme dark:text-primary"
                />
                <span>
                  {candidate.viewedAt
                    ? `Visto${candidate.viewedByName ? ` por ${candidate.viewedByName}` : ""} em ${formatDate(candidate.viewedAt)}`
                    : "Ainda não visto"}
                </span>
                {isManager && candidate.viewedAt && (
                  <button
                    type="button"
                    onClick={() => setMark({ seen: false }, "Marcado como não visto")}
                    disabled={marks.isPending}
                    className="cursor-pointer text-xs font-semibold text-slate-500 underline-offset-2 hover:text-theme hover:underline"
                  >
                    Marcar como não visto
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2 lg:justify-end">
            {isManager && candidate.status === "rejected" && (
              <Button
                variant="cancel"
                onClick={reevaluate}
                disabled={unreject.isPending}
                title="Tirar a rejeição e voltar a avaliar este candidato"
                className="h-9 gap-2 border-emerald-300 px-3.5 text-sm text-emerald-700 hover:bg-emerald-50 dark:border-emerald-800 dark:text-emerald-400"
              >
                <HugeiconsIcon icon={ArrowTurnBackwardIcon} className="size-4" strokeWidth={1.75} />
                Reavaliar
              </Button>
            )}
            {isManager && (
              <>
                <Button
                  variant="cancel"
                  aria-pressed={pinned}
                  disabled={marks.isPending}
                  onClick={() => setMark({ pinned: !pinned }, pinned ? "Candidato desafixado" : "Candidato fixado no topo da lista")}
                  className={markBtn(pinned, "border-theme bg-theme/10 text-theme")}
                >
                  <HugeiconsIcon icon={PinIcon} className={`size-4 ${pinned ? "fill-current" : ""}`} strokeWidth={1.75} />
                  {pinned ? "Fixado" : "Fixar"}
                </Button>
                <Button
                  variant="cancel"
                  aria-pressed={favorite}
                  disabled={marks.isPending}
                  onClick={() => setMark({ favorite: !favorite }, favorite ? "Removido dos favoritos" : "Adicionado aos favoritos")}
                  className={markBtn(favorite, "border-amber-400 bg-amber-50 text-amber-700 dark:bg-amber-950/30 dark:text-amber-400")}
                >
                  <HugeiconsIcon icon={StarIcon} className={`size-4 ${favorite ? "fill-current" : ""}`} strokeWidth={1.75} />
                  {favorite ? "Favorito" : "Favoritar"}
                </Button>
                <Button
                  variant="cancel"
                  aria-pressed={interviewed}
                  disabled={marks.isPending}
                  title={interviewed ? "Clique para tirar a marca de entrevistado" : undefined}
                  onClick={() =>
                    setMark(
                      { interviewed: !interviewed },
                      interviewed ? "Marca de entrevistado removida" : "Marcado como entrevistado",
                    )
                  }
                  className={markBtn(interviewed, "border-emerald-400 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-400")}
                >
                  <HugeiconsIcon icon={CoPresentIcon} className="size-4" strokeWidth={1.75} />
                  {interviewed ? "Entrevistado" : "Marcar entrevistado"}
                </Button>
              </>
            )}
            <Button
              variant="cancel"
              disabled={!candidate.hasResume}
              onClick={onViewCv}
              className="h-9 gap-2 px-3.5 text-sm"
            >
              <HugeiconsIcon icon={File01Icon} className="size-4" strokeWidth={1.75} />
              Ver CV
            </Button>

            <Select
              items={stageItems}
              value={effectiveSelectedStageId}
              onValueChange={(value) => onStageChange(value ?? "")}
              disabled={
                !isManager || pipelineStages.length === 0 || moveStageMutation.isPending
              }
            >
              <SelectTrigger
                aria-label="Etapa do pipeline"
                className="h-9! rounded-md border border-slate-300 bg-transparent px-3 text-sm font-medium text-slate-700 shadow-none hover:bg-slate-50 focus:ring-0 dark:border-neutral-600 dark:text-neutral-200 dark:hover:bg-neutral-800"
              >
                <SelectValue>{selectedStageName}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                {stageItems.map((stage) => (
                  <SelectItem key={stage.value} value={stage.value}>
                    {stage.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {hasStageChange && (
              <>
                <Button
                  type="button"
                  variant="cancel"
                  disabled={moveStageMutation.isPending}
                  onClick={onCancelStageChange}
                  className="h-9 px-3.5 text-sm"
                >
                  Cancelar
                </Button>
                <Button
                  type="button"
                  disabled={moveStageMutation.isPending}
                  onClick={onSaveStageChange}
                  className="h-9 gap-2 border-none bg-theme px-3.5 text-sm font-semibold text-white hover:bg-theme-hover"
                >
                  {moveStageMutation.isPending && <Spinner className="size-3.5" />}
                  {moveStageMutation.isPending ? "A guardar" : "Guardar"}
                </Button>
              </>
            )}

            {isManager && (
              <>
                <Button
                  variant="cancel"
                  onClick={onEdit}
                  className="h-9 gap-2 px-3.5 text-sm"
                >
                  <HugeiconsIcon icon={Edit02Icon} className="size-4" strokeWidth={1.75} />
                  Editar
                </Button>
                <RowDeleteButton onClick={onDelete} className="h-9 px-3.5" />
              </>
            )}

            <span aria-hidden className="mx-1 hidden h-6 w-px bg-slate-300 lg:block dark:bg-neutral-700" />
            <Button
              variant="ghost"
              aria-label="Fechar"
              title="Fechar"
              onClick={onClose}
              className="size-9 rounded-full p-0 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-neutral-400 dark:hover:bg-neutral-800 dark:hover:text-neutral-100"
            >
              <HugeiconsIcon icon={Cancel01Icon} className="size-5" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
