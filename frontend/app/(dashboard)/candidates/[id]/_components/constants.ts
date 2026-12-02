"use client";

import {
  AiScanTextIcon,
  QuestionIcon,
  Clock01Icon,
  TelegramIcon,
  CoPresentIcon,
  UserRemove01Icon,
  Mail01Icon,
  Quiz03Icon,
  TaskDone01Icon,
  TextAlignLeftIcon,
} from "@hugeicons/core-free-icons";

export function getInitials(first: string, last: string) {
  return `${first.charAt(0)}${last.charAt(0)}`.toUpperCase();
}

export const OFFER_STATUS_STYLES: Record<
  string,
  { bg: string; text: string; dot: string }
> = {
  draft: {
    bg: "bg-amber-50 dark:bg-amber-950/30",
    text: "text-amber-600 dark:text-amber-400",
    dot: "bg-amber-500",
  },
  sent: {
    bg: "bg-blue-50 dark:bg-blue-950/30",
    text: "text-blue-600 dark:text-blue-400",
    dot: "bg-blue-500",
  },
  viewed: {
    bg: "bg-cyan-50 dark:bg-cyan-950/30",
    text: "text-cyan-600 dark:text-cyan-400",
    dot: "bg-cyan-500",
  },
  accepted: {
    bg: "bg-green-50 dark:bg-green-950/30",
    text: "text-green-600 dark:text-green-400",
    dot: "bg-green-500",
  },
  declined: {
    bg: "bg-red-50 dark:bg-red-950/30",
    text: "text-red-500 dark:text-red-400",
    dot: "bg-red-500",
  },
  expired: {
    bg: "bg-orange-50 dark:bg-orange-950/30",
    text: "text-orange-600 dark:text-orange-400",
    dot: "bg-orange-500",
  },
};

/** Visible labels for the candidate status (values stay the same for logic) */
export const CANDIDATE_STATUS_LABELS: Record<string, string> = {
  active: "Ativo",
  rejected: "Rejeitado",
  offered: "Com proposta",
  hired: "Contratado",
  withdrawn: "Retirado",
};

/** Visible labels for the offer status (values stay the same for logic) */
export const OFFER_STATUS_LABELS: Record<string, string> = {
  draft: "Rascunho",
  sent: "Enviada",
  viewed: "Visualizada",
  accepted: "Aceite",
  declined: "Recusada",
  expired: "Expirada",
};

export const REJECTION_REASONS = [
  "Falta de competências necessárias",
  "Experiência insuficiente",
  "Desacordo na remuneração",
  "Dúvidas quanto ao enquadramento na cultura/equipa",
  "Os requisitos da função mudaram",
  "O candidato desistiu",
  "Outro",
] as const;

export type SectionId =
  | "ai-analysis"
  | "answers"
  | "cv-text"
  | "history"
  | "offer"
  | "interviews"
  | "rejection"
  | "email"
  | "scores"
  | "assignments";

export const SECTIONS = [
  { id: "cv-text" as SectionId, label: "Resumo do CV", icon: TextAlignLeftIcon },
  // Only when AI analysis is on
  { id: "ai-analysis" as SectionId, label: "Análise de IA", icon: AiScanTextIcon },
  { id: "answers" as SectionId, label: "Respostas", icon: QuestionIcon },
  { id: "history" as SectionId, label: "Histórico de Etapas", icon: Clock01Icon },
  { id: "offer" as SectionId, label: "Proposta", icon: TelegramIcon },
  { id: "interviews" as SectionId, label: "Entrevistas", icon: CoPresentIcon },
  { id: "rejection" as SectionId, label: "Rejeição", icon: UserRemove01Icon },
  { id: "email" as SectionId, label: "Enviar Email", icon: Mail01Icon },
  {
    id: "scores" as SectionId,
    label: "Pontuações",
    icon: Quiz03Icon,
  },
  { id: "assignments" as SectionId, label: "Trabalhos", icon: TaskDone01Icon },
];
