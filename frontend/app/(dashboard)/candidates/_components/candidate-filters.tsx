"use client";

import { useEffect, useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  ArrowDown01Icon,
  Briefcase01Icon,
  Calendar03Icon,
  Cancel01Icon,
  CancelCircleIcon,
  CheckmarkCircle02Icon,
  FilterHorizontalIcon,
  Location01Icon,
  PinIcon, CoPresentIcon,
  Search01Icon,
  StarIcon,
  UserMultiple02Icon,
  ViewIcon,
  ViewOffSlashIcon,
} from "@hugeicons/core-free-icons";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { Job } from "@/types";
import { clientFetch } from "@/lib/client-fetch";
import { getStatusLabel, type CandidateStatusFilter } from "../_lib/candidate-utils";
import {
  FLAG_LABELS,
  FLAG_ORDER,
  MARK_LABELS,
  MARK_ORDER,
  STATUS_ORDER,
  type MarkChoice,
  activeFilterChips,
  dateRangeLabel,
  locationLabel,
  clearFilter,
  filtersMenuCount,
  type CandidateFilterState,
  type CandidateSort,
  type FlagChoice,
} from "../_lib/candidate-filter-state";

export type { CandidateSort, FlagChoice } from "../_lib/candidate-filter-state";

interface CandidateFiltersProps {
  search: string;
  onSearchChange: (value: string) => void;
  jobs: Job[];
  value: CandidateFilterState;
  onChange: (next: CandidateFilterState) => void;
  /** Interviewers can't filter by score */
  hideScoreFilters?: boolean;
  onClear: () => void;
}

const STATUS_ICONS: Record<CandidateStatusFilter, typeof PinIcon> = {
  all: UserMultiple02Icon,
  not_rejected: CheckmarkCircle02Icon,
  rejected: CancelCircleIcon,
};

const MARK_ICONS: Record<Exclude<MarkChoice, "any">, typeof PinIcon> = {
  unseen: ViewOffSlashIcon,
  seen: ViewIcon,
  favorite: StarIcon,
  pinned: PinIcon,
  interviewed: CoPresentIcon,
  not_interviewed: CoPresentIcon,
};

const pillCls = (active: boolean) =>
  `inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border px-3 text-sm font-medium transition-colors ${
    active
      ? "border-theme bg-theme text-white"
      : "border-slate-300 bg-white text-slate-700 hover:border-theme/60 hover:text-slate-900 dark:border-neutral-600 dark:bg-neutral-900 dark:text-neutral-200"
  }`;

/** Procenter: always-visible quick filters, rejected / not rejected and the team's marks. */
function QuickFilters({
  value,
  onChange,
}: {
  value: CandidateFilterState;
  onChange: (next: CandidateFilterState) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2" role="toolbar" aria-label="Filtros rápidos">
      <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Estado">
        {STATUS_ORDER.map((status) => (
          <button
            key={status}
            type="button"
            aria-pressed={value.status === status}
            onClick={() => onChange({ ...value, status })}
            className={pillCls(value.status === status)}
          >
            <HugeiconsIcon icon={STATUS_ICONS[status]} className="size-4" strokeWidth={1.9} />
            {getStatusLabel(status)}
          </button>
        ))}
      </div>
      <span aria-hidden className="mx-1 hidden h-6 w-px bg-slate-300 sm:block dark:bg-neutral-700" />
      <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Marcações">
        {MARK_ORDER.map((mark) => {
          const active = value.mark === mark;
          return (
            <button
              key={mark}
              type="button"
              aria-pressed={active}
              title={active ? "Clique de novo para ver todos" : undefined}
              onClick={() => onChange({ ...value, mark: active ? "any" : mark })}
              className={pillCls(active)}
            >
              <HugeiconsIcon
                icon={MARK_ICONS[mark]}
                className={`size-4 ${mark === "favorite" || mark === "pinned" ? (active ? "fill-current" : "") : ""}`}
                strokeWidth={1.9}
              />
              {MARK_LABELS[mark]}
            </button>
          );
        })}
      </div>
    </div>
  );
}

const SORT_LABELS: Record<CandidateSort, string> = {
  newest: "Mais recentes primeiro",
  score: "Pontuação mais alta",
};

const triggerCls =
  "h-8! cursor-pointer rounded-md border border-slate-300 bg-gray-100 px-3 text-sm text-slate-800 shadow-none focus:ring-0 focus-visible:ring-0 dark:border-neutral-600 dark:bg-neutral-800 dark:text-neutral-200";

const barButtonCls = "h-8 gap-2 px-3 text-sm";

/** Searchable position list */
function PositionPicker({
  jobs,
  jobId,
  onSelect,
}: {
  jobs: Job[];
  jobId: number | undefined;
  onSelect: (jobId: number | undefined) => void;
}) {
  const [open, setOpen] = useState(false);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button
            type="button"
            variant="cancel"
            aria-label="Escolher uma vaga"
            className={`${barButtonCls} ${jobId ? "border-theme bg-theme/10" : ""}`}
          />
        }
      >
        <HugeiconsIcon icon={Briefcase01Icon} className="size-4" strokeWidth={1.75} />
        Vaga
        <HugeiconsIcon icon={ArrowDown01Icon} className="size-3.5 opacity-60" strokeWidth={2} />
      </PopoverTrigger>
      <PopoverContent className="w-72 p-0" align="start">
        <Command>
          <CommandInput placeholder="Pesquisar vagas..." />
          <CommandList>
            <CommandEmpty>Nenhuma vaga encontrada.</CommandEmpty>
            <CommandGroup>
              <CommandItem
                value="Todas as vagas"
                data-checked={jobId === undefined}
                onSelect={() => {
                  onSelect(undefined);
                  setOpen(false);
                }}
              >
                Todas as vagas
              </CommandItem>
              {jobs.map((job) => (
                <CommandItem
                  key={job.id}
                  value={`${job.title} ${job.id}`}
                  data-checked={job.id === jobId}
                  onSelect={() => {
                    onSelect(job.id);
                    setOpen(false);
                  }}
                >
                  <span className="truncate">{job.title}</span>
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

/** Today in Luanda, shifted by `offset` days, as "YYYY-MM-DD". */
function luandaDay(offset = 0, base?: string): string {
  const today = base ?? new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Luanda" }).format(new Date());
  const d = new Date(`${today}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + offset);
  return d.toISOString().slice(0, 10);
}

function datePresets(): { label: string; from: string; to: string }[] {
  const today = luandaDay();
  const [y, m] = today.split("-").map(Number) as [number, number];
  const pad = (n: number) => String(n).padStart(2, "0");
  const monthStart = `${y}-${pad(m)}-01`;
  const prevMonthEnd = luandaDay(-1, monthStart);
  return [
    { label: "Hoje", from: today, to: today },
    { label: "Ontem", from: luandaDay(-1), to: luandaDay(-1) },
    { label: "Últimos 7 dias", from: luandaDay(-6), to: today },
    { label: "Últimos 30 dias", from: luandaDay(-29), to: today },
    { label: "Este mês", from: monthStart, to: today },
    { label: "Mês passado", from: `${prevMonthEnd.slice(0, 7)}-01`, to: prevMonthEnd },
  ];
}

type LocationOptions = {
  provinces: { name: string; count: number; municipalities: { name: string; count: number }[] }[];
  bairros: { name: string; count: number }[];
};

/** Procenter: filter by where the applicant lives — província, then município(s), then bairro. */
function LocationFilter({
  value,
  onChange,
}: {
  value: CandidateFilterState;
  onChange: (next: CandidateFilterState) => void;
}) {
  const [open, setOpen] = useState(false);
  const [opts, setOpts] = useState<LocationOptions | null>(null);
  const [bairro, setBairro] = useState(value.bairro ?? "");
  const [munQuery, setMunQuery] = useState("");
  useEffect(() => setBairro(value.bairro ?? ""), [value.bairro]);
  useEffect(() => {
    if (!open) return;
    let alive = true;
    clientFetch<{ data: LocationOptions }>(`/candidates/locations${value.jobId ? `?job=${value.jobId}` : ""}`)
      .then((r) => alive && setOpts(r.data))
      .catch(() => alive && setOpts({ provinces: [], bairros: [] }));
    return () => { alive = false; };
  }, [open, value.jobId]);

  const active = !!(value.province || value.municipalities.length || value.bairro);
  const sameText = (a: string, b: string) =>
    a.localeCompare(b, "pt", { sensitivity: "base" }) === 0;
  const province = opts?.provinces.find((p) => value.province && sameText(p.name, value.province));
  const muns = (province?.municipalities ?? []).filter((m) =>
    !munQuery.trim() || m.name.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .includes(munQuery.trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")));
  const toggleMun = (name: string) => {
    const has = value.municipalities.some((m) => sameText(m, name));
    onChange({ ...value, municipalities: has ? value.municipalities.filter((m) => !sameText(m, name)) : [...value.municipalities, name] });
  };
  const applyBairro = () => onChange({ ...value, bairro: bairro.trim() || undefined });
  const lbl = "mb-1 block text-xs font-medium text-slate-600 dark:text-neutral-400";
  const selectCls =
    "h-8 w-full rounded-md border border-slate-300 bg-gray-100 px-2 text-sm dark:border-neutral-600 dark:bg-neutral-800";

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button
            type="button"
            variant="cancel"
            aria-label={active ? `Localização: ${locationLabel(value)}` : "Filtrar por localização"}
            className={`${barButtonCls} ${active ? "border-theme bg-theme/10" : ""}`}
          />
        }
      >
        <HugeiconsIcon icon={Location01Icon} className="size-4" strokeWidth={1.75} />
        Localização
        <HugeiconsIcon icon={ArrowDown01Icon} className="size-3.5 opacity-60" strokeWidth={2} />
      </PopoverTrigger>
      <PopoverContent className="w-80 gap-3" align="start">
        <p className="text-xs font-medium text-slate-600 dark:text-neutral-400">Onde o candidato vive</p>
        {!opts ? (
          <p className="text-sm text-slate-500">A carregar…</p>
        ) : (
          <>
            <div>
              <label htmlFor="filter-province" className={lbl}>Província</label>
              <select
                id="filter-province"
                value={province?.name ?? value.province ?? ""}
                onChange={(e) => onChange({ ...value, province: e.target.value || undefined, municipalities: [] })}
                className={selectCls}
              >
                <option value="">Todas as províncias</option>
                {opts.provinces.map((p) => (
                  <option key={p.name} value={p.name}>{p.name} ({p.count})</option>
                ))}
              </select>
            </div>
            <div>
              <p className={lbl}>Município {value.municipalities.length > 0 && <span className="text-theme">· {value.municipalities.length} escolhido(s)</span>}</p>
              {!province ? (
                <p className="text-xs text-slate-500">Escolha primeiro a província.</p>
              ) : (
                <>
                  {province.municipalities.length > 8 && (
                    <Input value={munQuery} onChange={(e) => setMunQuery(e.target.value)} placeholder="Procurar município" className="mb-1.5 h-8! text-sm" />
                  )}
                  <div className="max-h-44 overflow-y-auto rounded-md border border-slate-200 p-1.5 dark:border-neutral-700">
                    {muns.map((m) => (
                      <label key={m.name} className="flex cursor-pointer items-center gap-2 rounded px-1.5 py-1 text-sm hover:bg-slate-50 dark:hover:bg-neutral-800">
                        <Checkbox checked={value.municipalities.some((x) => sameText(x, m.name))} onCheckedChange={() => toggleMun(m.name)} />
                        <span className="flex-1">{m.name}</span>
                        <span className="text-xs text-slate-400">{m.count}</span>
                      </label>
                    ))}
                    {muns.length === 0 && <p className="px-1.5 py-1 text-xs text-slate-500">Nenhum município.</p>}
                  </div>
                </>
              )}
            </div>
            <div>
              <label htmlFor="filter-bairro" className={lbl}>Bairro</label>
              <div className="flex gap-1.5">
                <Input
                  id="filter-bairro"
                  list="filter-bairro-list"
                  value={bairro}
                  onChange={(e) => setBairro(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter") applyBairro(); }}
                  onBlur={applyBairro}
                  placeholder="Ex.: Cassequel"
                  className="h-8! text-sm"
                />
                <datalist id="filter-bairro-list">
                  {opts.bairros.map((b) => <option key={b.name} value={b.name} />)}
                </datalist>
              </div>
              <p className="mt-1 text-[11px] leading-snug text-slate-500">
                Procura o texto nas respostas sobre o bairro / &quot;onde reside&quot; (escritas pelos candidatos, podem ter erros).
              </p>
            </div>
          </>
        )}
        {active && (
          <Button
            type="button"
            variant="ghost"
            onClick={() => {
              setBairro("");
              onChange({ ...value, province: undefined, municipalities: [], bairro: undefined });
              setOpen(false);
            }}
            className="h-7 self-start px-2 text-xs text-slate-600 hover:text-slate-900 dark:text-neutral-400"
          >
            Limpar localização
          </Button>
        )}
      </PopoverContent>
    </Popover>
  );
}

/** Procenter: filter by application date — quick ranges or a custom from/to. */
function DateFilter({
  value,
  onChange,
}: {
  value: CandidateFilterState;
  onChange: (next: CandidateFilterState) => void;
}) {
  const [open, setOpen] = useState(false);
  const active = !!(value.dateFrom || value.dateTo);
  const presets = datePresets();
  const set = (dateFrom: string | undefined, dateTo: string | undefined) => {
    // Keep the range the right way round
    if (dateFrom && dateTo && dateFrom > dateTo) [dateFrom, dateTo] = [dateTo, dateFrom];
    onChange({ ...value, dateFrom, dateTo });
  };
  const dateInputCls =
    "h-8! bg-gray-100 dark:bg-neutral-800 border border-slate-300 dark:border-neutral-600 shadow-none rounded-md text-sm focus-visible:ring-0";

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button
            type="button"
            variant="cancel"
            aria-label={active ? `Data: ${dateRangeLabel(value.dateFrom, value.dateTo)}` : "Filtrar por data"}
            className={`${barButtonCls} ${active ? "border-theme bg-theme/10" : ""}`}
          />
        }
      >
        <HugeiconsIcon icon={Calendar03Icon} className="size-4" strokeWidth={1.75} />
        Data
        <HugeiconsIcon icon={ArrowDown01Icon} className="size-3.5 opacity-60" strokeWidth={2} />
      </PopoverTrigger>
      <PopoverContent className="w-72 gap-3" align="start">
        <p className="text-xs font-medium text-slate-600 dark:text-neutral-400">Data da candidatura</p>
        <div className="grid grid-cols-2 gap-1.5">
          {presets.map((p) => {
            const on = value.dateFrom === p.from && value.dateTo === p.to;
            return (
              <button
                key={p.label}
                type="button"
                aria-pressed={on}
                onClick={() => {
                  set(p.from, p.to);
                  setOpen(false);
                }}
                className={`h-8 cursor-pointer rounded-md border px-2 text-sm transition-colors ${
                  on
                    ? "border-theme bg-theme text-white"
                    : "border-slate-300 bg-white text-slate-700 hover:border-theme/60 dark:border-neutral-600 dark:bg-neutral-900 dark:text-neutral-200"
                }`}
              >
                {p.label}
              </button>
            );
          })}
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label htmlFor="filter-date-from" className="mb-1 block text-xs font-medium text-slate-600 dark:text-neutral-400">
              De
            </label>
            <Input
              id="filter-date-from"
              type="date"
              value={value.dateFrom ?? ""}
              max={value.dateTo}
              onChange={(e) => set(e.target.value || undefined, value.dateTo)}
              className={dateInputCls}
            />
          </div>
          <div>
            <label htmlFor="filter-date-to" className="mb-1 block text-xs font-medium text-slate-600 dark:text-neutral-400">
              Até
            </label>
            <Input
              id="filter-date-to"
              type="date"
              value={value.dateTo ?? ""}
              min={value.dateFrom}
              onChange={(e) => set(value.dateFrom, e.target.value || undefined)}
              className={dateInputCls}
            />
          </div>
        </div>
        {active && (
          <Button
            type="button"
            variant="ghost"
            onClick={() => {
              set(undefined, undefined);
              setOpen(false);
            }}
            className="h-7 self-start px-2 text-xs text-slate-600 hover:text-slate-900 dark:text-neutral-400"
          >
            Limpar data
          </Button>
        )}
      </PopoverContent>
    </Popover>
  );
}

/** Number input that applies after typing stops */
function MinNumberField({
  id,
  max,
  placeholder,
  value,
  onChange,
}: {
  id: string;
  max: number;
  placeholder: string;
  value: number | undefined;
  onChange: (value: number | undefined) => void;
}) {
  const text = (v: number | undefined) => (v === undefined ? "" : String(v));
  const [draft, setDraft] = useState(text(value));
  const [seen, setSeen] = useState(value);
  // Sync when the filter is changed from outside
  if (value !== seen) {
    setSeen(value);
    setDraft(text(value));
  }

  useEffect(() => {
    const t = setTimeout(() => {
      const parsed = draft.trim() === "" ? NaN : Number(draft);
      const next = Number.isFinite(parsed) ? Math.min(max, Math.max(0, parsed)) : undefined;
      if (next !== value) onChange(next);
    }, 350);
    return () => clearTimeout(t);
  }, [draft, value, onChange, max]);

  return (
    <Input
      id={id}
      type="number"
      inputMode="numeric"
      min={0}
      max={max}
      placeholder={placeholder}
      value={draft}
      onChange={(e) => setDraft(e.target.value)}
      className="h-8! bg-gray-100 dark:bg-neutral-800 border border-slate-300 dark:border-neutral-600 shadow-none rounded-md text-sm focus-visible:ring-0"
    />
  );
}

function FiltersMenu({
  value,
  onChange,
  hideScoreFilters,
}: {
  value: CandidateFilterState;
  onChange: (next: CandidateFilterState) => void;
  hideScoreFilters?: boolean | undefined;
}) {
  // Score filters are hidden for interviewers, so don't count them
  const count = filtersMenuCount(hideScoreFilters ? { ...value, minScore: undefined, fullyScored: false } : value);
  const label = (text: string) => (
    <p className="mb-1.5 text-xs font-medium text-slate-600 dark:text-neutral-400">{text}</p>
  );

  return (
    <Popover>
      <PopoverTrigger
        render={
          <Button
            type="button"
            variant="cancel"
            aria-label={count > 0 ? `Filtros, ${count} ativos` : "Filtros"}
            className={`${barButtonCls} ${count > 0 ? "border-theme bg-theme/10" : ""}`}
          />
        }
      >
        <HugeiconsIcon icon={FilterHorizontalIcon} className="size-4" strokeWidth={1.75} />
        Filtros
        {count > 0 && (
          <span className="rounded-full bg-theme px-1.5 text-[11px] font-semibold leading-5 text-white">{count}</span>
        )}
      </PopoverTrigger>
      <PopoverContent className="w-72 gap-4" align="start">
        <div>
          {label("Marcadores")}
          <Select value={value.flag} onValueChange={(v) => onChange({ ...value, flag: v as FlagChoice })}>
            <SelectTrigger aria-label="Filtrar por marcador" className={`${triggerCls} w-full`}>
              <SelectValue>{FLAG_LABELS[value.flag]}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              {FLAG_ORDER.map((flag) => (
                <SelectItem key={flag} value={flag}>
                  {FLAG_LABELS[flag]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {!hideScoreFilters && (
          <>
            <div>
              <label htmlFor="filter-min-score" className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-neutral-400">
                Pontuação mínima
              </label>
              <MinNumberField
                id="filter-min-score"
                max={100}
                placeholder="ex.: 70"
                value={value.minScore}
                onChange={(minScore) => onChange({ ...value, minScore })}
              />
            </div>

            <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-800 dark:text-neutral-200">
              <Checkbox
                variant="theme"
                checked={value.fullyScored}
                onCheckedChange={(checked) => onChange({ ...value, fullyScored: !!checked })}
              />
              Todas as partes pontuadas
            </label>
          </>
        )}

        <div>
          <label htmlFor="filter-min-experience" className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-neutral-400">
            Anos mínimos de experiência
          </label>
          <MinNumberField
            id="filter-min-experience"
            max={60}
            placeholder="ex.: 3"
            value={value.minExperience}
            onChange={(minExperience) => onChange({ ...value, minExperience })}
          />
          <p className="mt-1.5 text-xs text-slate-500 dark:text-neutral-400">
            Estimado a partir das datas em cada CV. Os candidatos cujo CV não indica datas são excluídos.
          </p>
        </div>
      </PopoverContent>
    </Popover>
  );
}

export function CandidateFilters({
  search,
  onSearchChange,
  jobs,
  value,
  onChange,
  hideScoreFilters,
  onClear,
}: CandidateFiltersProps) {
  const chips = activeFilterChips(value, jobs).filter(
    (chip) => !(hideScoreFilters && (chip.key === "minScore" || chip.key === "fullyScored")),
  );

  return (
    <div className="flex flex-col gap-2 border-b border-slate-300 px-4 py-2.5 sm:px-6 dark:border-neutral-700">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative w-full sm:w-64">
          <HugeiconsIcon
            icon={Search01Icon}
            className="pointer-events-none absolute left-3 top-1/2 z-10 size-3.5 -translate-y-1/2 text-slate-400 dark:text-neutral-500"
          />
          <Input
            placeholder="Pesquisar nome, email ou CV"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            className="pl-9 h-8! bg-gray-100 dark:bg-neutral-800 border border-slate-300 dark:border-neutral-600 shadow-none rounded-md text-sm placeholder:text-slate-400 dark:placeholder:text-neutral-500 focus-visible:ring-0"
          />
        </div>

        <PositionPicker jobs={jobs} jobId={value.jobId} onSelect={(jobId) => onChange({ ...value, jobId })} />
        <DateFilter value={value} onChange={onChange} />
        <LocationFilter value={value} onChange={onChange} />
        <FiltersMenu value={value} onChange={onChange} hideScoreFilters={hideScoreFilters} />

        <Select value={value.sort} onValueChange={(v) => onChange({ ...value, sort: v as CandidateSort })}>
          <SelectTrigger aria-label="Ordenar candidatos" className={`${triggerCls} w-52`}>
            <SelectValue>{SORT_LABELS[value.sort]}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            {(Object.keys(SORT_LABELS) as CandidateSort[]).map((sort) => (
              <SelectItem key={sort} value={sort}>
                {SORT_LABELS[sort]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <QuickFilters value={value} onChange={onChange} />

      {chips.length > 0 && (
        <div className="flex flex-wrap items-center gap-2" aria-label="Filtros ativos">
          {chips.map((chip) => (
            <span
              key={chip.key}
              className="inline-flex max-w-full items-center gap-1 rounded-full border border-theme/30 bg-theme/10 py-0.5 pl-3 pr-1 text-xs font-medium text-slate-900 dark:text-neutral-100"
            >
              <span className="truncate">{chip.label}</span>
              <button
                type="button"
                aria-label={`Remover filtro: ${chip.label}`}
                onClick={() => onChange(clearFilter(value, chip.key))}
                className="flex size-5 cursor-pointer items-center justify-center rounded-full text-slate-600 hover:bg-theme/20 dark:text-neutral-300"
              >
                <HugeiconsIcon icon={Cancel01Icon} className="size-3" strokeWidth={2.5} />
              </button>
            </span>
          ))}
          <Button
            type="button"
            variant="ghost"
            onClick={onClear}
            className="h-6 px-2 text-xs font-medium text-slate-600 hover:bg-transparent hover:text-slate-900 dark:text-neutral-400 dark:hover:text-neutral-100"
          >
            Limpar tudo
          </Button>
        </div>
      )}
    </div>
  );
}
