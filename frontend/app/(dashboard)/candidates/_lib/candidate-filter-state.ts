import type { CandidateFlagFilter, CandidateMarkFilter } from "@/hooks/queries/use-candidates";
import type { Job } from "@/types";
import type { CandidateStatusFilter } from "./candidate-utils";

export type CandidateSort = "newest" | "score";
export type FlagChoice = CandidateFlagFilter | "any";
export type MarkChoice = CandidateMarkFilter | "any";

export const MARK_ORDER: CandidateMarkFilter[] = ["unseen", "seen", "favorite", "pinned", "interviewed", "not_interviewed"];
export const MARK_LABELS: Record<CandidateMarkFilter, string> = {
  unseen: "Não vistos",
  seen: "Vistos",
  favorite: "Favoritos",
  pinned: "Fixados",
  interviewed: "Entrevistados",
  not_interviewed: "Por entrevistar",
};

/** Candidate list filters, except search */
export interface CandidateFilterState {
  jobId: number | undefined;
  status: CandidateStatusFilter;
  /** Procenter: seen / unseen / favourites / pinned. */
  mark: MarkChoice;
  sort: CandidateSort;
  /** 0-100. Undefined means no minimum. */
  minScore: number | undefined;
  flag: FlagChoice;
  fullyScored: boolean;
  /** Min years of experience, an estimate */
  minExperience: number | undefined;
  /** Procenter: application date range, "YYYY-MM-DD", inclusive. */
  dateFrom: string | undefined;
  dateTo: string | undefined;
  /** Procenter: where the applicant lives */
  province: string | undefined;
  municipalities: string[];
  bairro: string | undefined;
}

const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
const asDay = (v: string | null) => (v && DAY_RE.test(v) ? v : undefined);

/** "YYYY-MM-DD" → "19/11/2026" */
export const formatDay = (day: string) => day.split("-").reverse().join("/");

/** Label for a date range */
export function dateRangeLabel(from: string | undefined, to: string | undefined): string {
  if (from && to) return from === to ? `Candidatou-se em ${formatDay(from)}` : `De ${formatDay(from)} a ${formatDay(to)}`;
  if (from) return `Desde ${formatDay(from)}`;
  if (to) return `Até ${formatDay(to)}`;
  return "";
}

/** "Luanda · Maianga, Viana · Bairro Cassequel" */
export function locationLabel(state: Pick<CandidateFilterState, "province" | "municipalities" | "bairro">): string {
  const parts: string[] = [];
  if (state.province) parts.push(state.province);
  if (state.municipalities.length) parts.push(state.municipalities.join(", "));
  if (state.bairro) parts.push(`Bairro: ${state.bairro}`);
  return parts.join(" · ");
}

export const EMPTY_FILTERS: CandidateFilterState = {
  jobId: undefined,
  status: "all",
  mark: "any",
  sort: "newest",
  minScore: undefined,
  flag: "any",
  fullyScored: false,
  minExperience: undefined,
  dateFrom: undefined,
  dateTo: undefined,
  province: undefined,
  municipalities: [],
  bairro: undefined,
};

export const FLAG_LABELS: Record<FlagChoice, string> = {
  any: "Quaisquer marcadores",
  flagged: "Sinalizados",
  knocked_out: "Não cumpre os requisitos",
  failed_assessment: "Reprovado na avaliação",
  assessment_expired: "Avaliação expirada",
  none: "Sem marcadores",
};

export const FLAG_ORDER: FlagChoice[] = [
  "any",
  "flagged",
  "knocked_out",
  "failed_assessment",
  "assessment_expired",
  "none",
];

export const STATUS_ORDER: CandidateStatusFilter[] = ["all", "not_rejected", "rejected"];

/** Read filters from the URL */
export function parseFilterState(params: URLSearchParams): CandidateFilterState {
  const job = Number(params.get("job"));
  const rawStatus = params.get("status");
  // Old links said "active"
  const status = (rawStatus === "active" ? "not_rejected" : rawStatus) as CandidateStatusFilter | null;
  const mark = params.get("mark") as CandidateMarkFilter | null;
  const flag = params.get("flag") as FlagChoice | null;
  const minScore = params.get("minScore");
  const min = minScore === null || minScore.trim() === "" ? NaN : Number(minScore);
  const minExperience = params.get("minExperience");
  const years = minExperience === null || minExperience.trim() === "" ? NaN : Number(minExperience);

  return {
    jobId: Number.isInteger(job) && job > 0 ? job : undefined,
    status: status && STATUS_ORDER.includes(status) ? status : "all",
    mark: mark && MARK_ORDER.includes(mark) ? mark : "any",
    sort: params.get("sort") === "score" ? "score" : "newest",
    minScore: Number.isFinite(min) ? Math.min(100, Math.max(0, min)) : undefined,
    flag: flag && FLAG_ORDER.includes(flag) ? flag : "any",
    fullyScored: params.get("fullyScored") === "true",
    minExperience: Number.isFinite(years) ? Math.min(60, Math.max(0, years)) : undefined,
    dateFrom: asDay(params.get("dateFrom")),
    dateTo: asDay(params.get("dateTo")),
    province: params.get("province")?.trim() || undefined,
    municipalities: (params.get("municipality") ?? "").split("|").map((m) => m.trim()).filter(Boolean),
    bairro: params.get("bairro")?.trim() || undefined,
  };
}

/** Write filters to the URL, only non defaults */
export function toFilterParams(state: CandidateFilterState): URLSearchParams {
  const params = new URLSearchParams();
  if (state.jobId) params.set("job", String(state.jobId));
  if (state.status !== "all") params.set("status", state.status);
  if (state.mark !== "any") params.set("mark", state.mark);
  if (state.sort !== "newest") params.set("sort", state.sort);
  if (state.minScore !== undefined) params.set("minScore", String(state.minScore));
  if (state.flag !== "any") params.set("flag", state.flag);
  if (state.fullyScored) params.set("fullyScored", "true");
  if (state.minExperience !== undefined) params.set("minExperience", String(state.minExperience));
  if (state.dateFrom) params.set("dateFrom", state.dateFrom);
  if (state.dateTo) params.set("dateTo", state.dateTo);
  if (state.province) params.set("province", state.province);
  if (state.municipalities.length) params.set("municipality", state.municipalities.join("|"));
  if (state.bairro) params.set("bairro", state.bairro);
  return params;
}

export interface FilterChip {
  /** Which filter this chip clears. */
  key: "job" | "status" | "minScore" | "flag" | "fullyScored" | "minExperience" | "date" | "location";
  label: string;
}

/** One chip per active filter */
export function activeFilterChips(state: CandidateFilterState, jobs: Pick<Job, "id" | "title">[]): FilterChip[] {
  const chips: FilterChip[] = [];
  if (state.jobId) {
    chips.push({ key: "job", label: jobs.find((j) => j.id === state.jobId)?.title ?? "Vaga selecionada" });
  }
  if (state.dateFrom || state.dateTo) chips.push({ key: "date", label: dateRangeLabel(state.dateFrom, state.dateTo) });
  const loc = locationLabel(state);
  if (loc) chips.push({ key: "location", label: loc });
  if (state.minScore !== undefined) chips.push({ key: "minScore", label: `Pontuação ${state.minScore}+` });
  if (state.flag !== "any") chips.push({ key: "flag", label: FLAG_LABELS[state.flag] });
  if (state.fullyScored) chips.push({ key: "fullyScored", label: "Todas as partes pontuadas" });
  if (state.minExperience !== undefined) {
    chips.push({ key: "minExperience", label: `Cerca de ${state.minExperience}+ anos de experiência` });
  }
  return chips;
}

/** Count of active filters in the menu */
export function filtersMenuCount(state: CandidateFilterState): number {
  return (
    (state.minScore !== undefined ? 1 : 0) +
    (state.flag !== "any" ? 1 : 0) +
    (state.fullyScored ? 1 : 0) +
    (state.minExperience !== undefined ? 1 : 0)
  );
}

/** Applies the change that removing a chip stands for. */
export function clearFilter(state: CandidateFilterState, key: FilterChip["key"]): CandidateFilterState {
  switch (key) {
    case "job":
      return { ...state, jobId: undefined };
    case "status":
      return { ...state, status: "all" };
    case "minScore":
      return { ...state, minScore: undefined };
    case "flag":
      return { ...state, flag: "any" };
    case "fullyScored":
      return { ...state, fullyScored: false };
    case "minExperience":
      return { ...state, minExperience: undefined };
    case "date":
      return { ...state, dateFrom: undefined, dateTo: undefined };
    case "location":
      return { ...state, province: undefined, municipalities: [], bairro: undefined };
  }
}

const FILTER_PARAM_KEYS = ["job", "status", "mark", "sort", "minScore", "flag", "fullyScored", "minExperience", "dateFrom", "dateTo", "province", "municipality", "bairro"] as const;

/** Whether the address carries any filter at all. */
export const hasFilterParams = (params: URLSearchParams) => FILTER_PARAM_KEYS.some((key) => params.has(key));

/** Use URL filters, or the saved ones */
export function resolveFilterState(url: URLSearchParams, stored: string | null): CandidateFilterState {
  return parseFilterState(hasFilterParams(url) ? url : new URLSearchParams(stored ?? ""));
}
