import type { Job } from "@/types";

export const EMPLOYMENT_TYPE_LABELS: Record<Job["employmentType"], string> = {
  full_time: "Tempo Inteiro",
  part_time: "Tempo Parcial",
  contract: "Contrato",
  internship: "Estágio",
  freelance: "Freelance",
};

export const STATUS_LABELS: Record<Job["status"], string> = {
  draft: "Rascunho",
  inactive: "Inativo",
  published: "Publicado",
  closed: "Fechado",
  archived: "Arquivado",
};

export const PAY_FREQUENCY_LABELS: Record<string, string> = {
  hourly: "Por hora",
  monthly: "Mensal",
  yearly: "Anual",
};
