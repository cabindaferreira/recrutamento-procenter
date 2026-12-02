"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  ArrowLeft01Icon,
  ArrowRight01Icon,
  Clock01Icon,
  Search01Icon,
} from "@hugeicons/core-free-icons";

import {
  ALL,
  NO_FILTERS,
  departmentNames,
  employmentLabel,
  employmentTypesIn,
  filterJobs,
  shortDescription,
  type CareerJobRow,
} from "../_lib/careers-utils";

/** The width everything on the page lines up to */
export const pageWidth = "mx-auto w-full max-w-[1200px] px-6 sm:px-8";

/** Last millisecond of the current month, in the viewer's time zone. */
function endOfMonth(): number {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59, 999).getTime();
}

function formatRemaining(ms: number): string {
  if (ms <= 0) return "Encerrado";
  const totalSeconds = Math.floor(ms / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${days}d ${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
}

/** Live countdown to the end of the current month: every job closes applications then. */
function DeadlineCountdown() {
  // null until mounted, so server and first client render match (no hydration mismatch)
  const [remaining, setRemaining] = useState<string | null>(null);

  useEffect(() => {
    const tick = () => setRemaining(formatRemaining(endOfMonth() - Date.now()));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  return (
    <span className="pc-tag pc-tag-time">
      <HugeiconsIcon icon={Clock01Icon} className="size-3.5" strokeWidth={2} />
      {remaining === null
        ? "Candidaturas até ao fim do mês"
        : remaining === "Encerrado"
          ? "Candidaturas encerradas"
          : `Termina em ${remaining}`}
    </span>
  );
}

export type CareersBrand = {
  name: string;
  logoUrl: string | null;
  description: string | null;
  website: string | null;
} | null;

/** Plain text from Settings, any length; keep the line breaks it was written with. */
function CompanyDescription({ text }: { text: string }) {
  const [expanded, setExpanded] = useState(false);
  const short = shortDescription(text);

  return (
    <p className="mt-3 max-w-5xl whitespace-pre-line text-[17px] leading-relaxed text-slate-600 dark:text-neutral-400">
      {expanded || !short ? text : short}
      {short && (
        <>
          {" "}
          <button
            type="button"
            aria-expanded={expanded}
            onClick={() => setExpanded((open) => !open)}
            className="cursor-pointer font-medium text-slate-800 underline underline-offset-4 hover:text-slate-950 dark:text-neutral-200 dark:hover:text-white"
          >
            {expanded ? "Ver menos" : "Ver mais"}
          </button>
        </>
      )}
    </p>
  );
}

const DEP_COLORS = ["#0ea5e9", "#f97316", "#8b5cf6", "#f91b28", "#10b981", "#64748b", "#0891b2", "#ca8a04", "#db2777", "#2563eb", "#7c3aed", "#059669"];
function depColor(name: string) {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
  return DEP_COLORS[h % DEP_COLORS.length]!;
}
/** "Agência de Viagens e Turismo" -> "AV" */
function depInitials(name: string) {
  return name
    .split(/[\s/,]+/)
    .filter((w) => w.length > 2 && w[0] === w[0]!.toUpperCase())
    .slice(0, 2)
    .map((w) => w[0])
    .join("");
}
function ageDays(createdAt: string, now: number) {
  const t = new Date(createdAt).getTime();
  return Number.isNaN(t) ? null : Math.max(0, Math.floor((now - t) / 86_400_000));
}
function ageLabel(days: number | null) {
  if (days === null) return "";
  if (days === 0) return "Hoje";
  if (days === 1) return "Ontem";
  return `Há ${days} dias`;
}

/** Job card (Proposta 3): age + save, department icon, title, summary, tags, Detalhes / Candidatar-me */
function JobCard({
  job,
  now,
  saved,
  onToggleSave,
}: {
  job: CareerJobRow;
  now: number;
  saved: boolean;
  onToggleSave: () => void;
}) {
  const days = ageDays(job.createdAt, now);
  return (
    <li>
      <article className="pc-jc3">
        <div className="pc-jc3-top">
          <span>{ageLabel(days)}</span>
          <button
            type="button"
            className={`pc-save${saved ? " on" : ""}`}
            aria-pressed={saved}
            aria-label={saved ? "Remover das vagas guardadas" : "Guardar vaga para depois"}
            title={saved ? "Guardada" : "Guardar para depois"}
            onClick={onToggleSave}
          >
            <svg viewBox="0 0 24 24" aria-hidden><path d="M6 3h12v18l-6-4-6 4z" /></svg>
          </button>
        </div>
        <div className="pc-jc3-who">
          <span className="pc-ico" style={{ background: depColor(job.departmentName) }} aria-hidden>
            {depInitials(job.departmentName)}
          </span>
          <div className="min-w-0">
            <div className="pc-jc3-dep">{job.departmentName}</div>
            {job.location && <div className="pc-jc3-loc">{job.location}</div>}
          </div>
        </div>
        <h3 className="pc-jc3-title">
          <Link href={`/careers/${job.id}`}>{job.title}</Link>
        </h3>
        {job.summary && <p className="pc-jc3-sum">{job.summary}</p>}
        <div className="pc-jc-tags">
          <span className="pc-tag pc-tag-type">{employmentLabel(job.employmentType)}</span>
          <span className="pc-tag pc-tag-test">Teste presencial</span>
          {days !== null && days < 7 && <span className="pc-tag pc-tag-new">Nova</span>}
          <DeadlineCountdown />
        </div>
        <div className="pc-jc3-acts">
          <Link href={`/careers/${job.id}`} className="pc-b pc-b-out">Detalhes</Link>
          <Link href={`/careers/${job.id}#apply-form`} className="pc-b pc-b-red">Candidatar-me</Link>
        </div>
      </article>
    </li>
  );
}

/** Header (Proposta 1): centred badge, big title, pill search, department shortcuts */
export function CareersHeader({
  brand,
  total,
  search,
  onSearch,
  onSubmit,
  chips,
}: {
  brand: CareersBrand;
  total?: number;
  search?: string;
  onSearch?: (v: string) => void;
  onSubmit?: () => void;
  chips?: React.ReactNode;
}) {
  return (
    <header className="pc-hero">
      <div className={`${pageWidth} pc-hero-in`}>
        <p className="pc-hero-badge">
          {total ? `${total} ${total === 1 ? "vaga aberta" : "vagas abertas"} em Luanda` : "Recrutamento"}
        </p>
        <h1 className="pc-hero-title">
          Candidate-se, faça o teste e construa a sua <span>carreira</span>
        </h1>
        <p className="pc-hero-sub">
          Candidatar-se é simples e rápido. A equipa de recrutamento analisa todas as candidaturas e
          contacta os candidatos selecionados.
        </p>
        {brand?.description && <CompanyDescription text={brand.description} />}
        {onSearch && (
          <form
            role="search"
            className="pc-search"
            onSubmit={(e) => {
              e.preventDefault();
              onSubmit?.();
            }}
          >
            <input
              id="pc-search"
              type="search"
              aria-label="Pesquisar vagas"
              placeholder="Pesquisar vagas"
              value={search ?? ""}
              onChange={(e) => onSearch(e.target.value)}
            />
            <button type="submit" aria-label="Pesquisar">
              <HugeiconsIcon icon={Search01Icon} className="size-5" strokeWidth={2.2} />
            </button>
          </form>
        )}
        {chips}
      </div>
    </header>
  );
}

/** Department shortcuts in a row, with arrows when they do not all fit */
function DepartmentChips({
  departments,
  value,
  onChange,
}: {
  departments: string[];
  value: string;
  onChange: (v: string) => void;
}) {
  const row = useRef<HTMLDivElement>(null);
  const scroll = (dir: number) => row.current?.scrollBy({ left: dir * 260, behavior: "smooth" });
  const items = [{ v: ALL, l: "Todas" }, ...departments.map((d) => ({ v: d, l: d }))];
  return (
    <div className="pc-chips">
      <button type="button" className="pc-arrow" aria-label="Departamentos anteriores" onClick={() => scroll(-1)}>
        <HugeiconsIcon icon={ArrowLeft01Icon} className="size-4" strokeWidth={2} />
      </button>
      <div className="pc-chips-row" ref={row} role="group" aria-label="Departamento">
        {items.map((it) => (
          <button
            key={it.v}
            type="button"
            aria-pressed={value === it.v}
            className={`pc-chip${value === it.v ? " on" : ""}`}
            onClick={() => onChange(it.v)}
          >
            {it.l}
          </button>
        ))}
      </div>
      <button type="button" className="pc-arrow" aria-label="Mais departamentos" onClick={() => scroll(1)}>
        <HugeiconsIcon icon={ArrowRight01Icon} className="size-4" strokeWidth={2} />
      </button>
    </div>
  );
}

const SAVED_KEY = "pc-vagas-guardadas";

function CheckRow({ label, count, checked, onChange }: { label: string; count?: number; checked: boolean; onChange: () => void }) {
  return (
    <label className="pc-check">
      <input type="checkbox" checked={checked} onChange={onChange} />
      <span>{label}</span>
      {count !== undefined && <em>{count}</em>}
    </label>
  );
}

export function CareersJobsList({
  jobs,
  brand,
}: {
  jobs: CareerJobRow[];
  brand: CareersBrand;
}) {
  const [search, setSearch] = useState("");
  const [deps, setDeps] = useState<string[]>([]);
  const [types, setTypes] = useState<string[]>([]);
  const [posted, setPosted] = useState<0 | 7 | 30>(0);
  const [savedOnly, setSavedOnly] = useState(false);
  const [saved, setSaved] = useState<number[]>([]);
  const [sideOpen, setSideOpen] = useState(false);
  const [now] = useState(() => Date.now());

  useEffect(() => {
    try {
      const v = JSON.parse(localStorage.getItem(SAVED_KEY) ?? "[]");
      if (Array.isArray(v)) setSaved(v.filter((n) => typeof n === "number"));
    } catch {}
  }, []);
  const toggleSave = (id: number) =>
    setSaved((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      try { localStorage.setItem(SAVED_KEY, JSON.stringify(next)); } catch {}
      return next;
    });

  const departments = useMemo(() => departmentNames(jobs), [jobs]);
  const typeList = useMemo(() => employmentTypesIn(jobs), [jobs]);
  const toggle = (list: string[], v: string) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

  const filtered = useMemo(() => {
    const base = filterJobs(jobs, { ...NO_FILTERS, search });
    return base
      .filter((j) => deps.length === 0 || deps.includes(j.departmentName))
      .filter((j) => types.length === 0 || types.includes(j.employmentType))
      .filter((j) => !posted || (ageDays(j.createdAt, now) ?? 999) < posted)
      .filter((j) => !savedOnly || saved.includes(j.id))
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime() || b.id - a.id);
  }, [jobs, search, deps, types, posted, savedOnly, saved, now]);

  const activeCount = deps.length + types.length + (posted ? 1 : 0) + (savedOnly ? 1 : 0);
  const isFiltered = activeCount > 0 || search.trim() !== "";
  const clear = () => { setSearch(""); setDeps([]); setTypes([]); setPosted(0); setSavedOnly(false); };
  const toList = () => document.getElementById("vagas")?.scrollIntoView({ behavior: "smooth", block: "start" });
  const countDep = (d: string) => jobs.filter((j) => j.departmentName === d).length;

  return (
    <div>
      <CareersHeader
        brand={brand}
        total={jobs.length}
        search={search}
        onSearch={setSearch}
        onSubmit={toList}
        chips={
          departments.length > 1 ? (
            <DepartmentChips
              departments={departments}
              value={deps.length === 1 ? deps[0]! : deps.length === 0 ? ALL : "__varios"}
              onChange={(v) => { setDeps(v === ALL ? [] : [v]); }}
            />
          ) : null
        }
      />

      <main id="vagas" className={`${pageWidth} pc-list`}>
        <div className="pc-list-head">
          <h2 className="pc-sec-title">
            <span>Vagas</span> abertas
          </h2>
          <p aria-live="polite" className="pc-count">
            {isFiltered ? `${filtered.length} de ${jobs.length}` : `${jobs.length} vagas`}
            {isFiltered && (
              <>
                {" · "}
                <button type="button" onClick={clear}>Limpar filtros</button>
              </>
            )}
          </p>
          <button type="button" className="pc-side-toggle" aria-expanded={sideOpen} onClick={() => setSideOpen((o) => !o)}>
            Filtrar vagas{activeCount ? ` (${activeCount})` : ""}
          </button>
        </div>

        <div className="pc-list-body">
          <aside className={`pc-side${sideOpen ? " open" : ""}`} aria-label="Filtrar vagas">
            <div className="pc-side-t">Filtrar vagas</div>
            {departments.length > 1 && (
              <fieldset>
                <legend>Departamento</legend>
                {departments.map((d) => (
                  <CheckRow key={d} label={d} count={countDep(d)} checked={deps.includes(d)} onChange={() => setDeps((l) => toggle(l, d))} />
                ))}
              </fieldset>
            )}
            <fieldset>
              <legend>Tipo de contrato</legend>
              {typeList.map((t) => (
                <CheckRow key={t} label={employmentLabel(t)} checked={types.includes(t)} onChange={() => setTypes((l) => toggle(l, t))} />
              ))}
            </fieldset>
            <fieldset>
              <legend>Publicada</legend>
              <CheckRow label="Últimos 7 dias" checked={posted === 7} onChange={() => setPosted((p) => (p === 7 ? 0 : 7))} />
              <CheckRow label="Últimos 30 dias" checked={posted === 30} onChange={() => setPosted((p) => (p === 30 ? 0 : 30))} />
            </fieldset>
            <fieldset>
              <legend>Guardadas</legend>
              <CheckRow label="Só as vagas guardadas" count={saved.length} checked={savedOnly} onChange={() => setSavedOnly((v) => !v)} />
            </fieldset>
          </aside>

          <div className="pc-list-main">
            {filtered.length === 0 ? (
              <p className="pc-empty">
                {savedOnly && saved.length === 0
                  ? "Ainda não guardou nenhuma vaga. Use o marcador no canto de cada vaga para a guardar."
                  : "Nenhuma vaga corresponde à sua pesquisa."}
              </p>
            ) : (
              <ul className="pc-grid">
                {filtered.map((job) => (
                  <JobCard key={job.id} job={job} now={now} saved={saved.includes(job.id)} onToggleSave={() => toggleSave(job.id)} />
                ))}
              </ul>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

const HOW_STEPS = [
  { title: "Escolha a vaga", text: "Pesquise ou use os botões de departamento e abra a vaga que lhe interessa." },
  { title: "Envie o seu CV", text: "Preencha o formulário e anexe o CV em PDF (até 10 MB)." },
  { title: "Marque o teste", text: "Escolha o dia e a hora do teste presencial, de segunda a sexta." },
  { title: "Aguarde o contacto", text: "Recebe a confirmação por email e entramos em contacto se avançar." },
];

/** "Como funciona", "Já me candidatei" and "Contactos": the targets of the top bar links */
export function CareersInfo() {
  return (
    <div className={`${pageWidth} pc-info`}>
      <section id="como-funciona" className="pc-info-card pc-how">
        <h2 className="pc-sec-title"><span>Como</span> funciona</h2>
        <ol className="pc-how-steps">
          {HOW_STEPS.map((s, i) => (
            <li key={s.title}>
              <span className="pc-how-n" aria-hidden>{i + 1}</span>
              <h3>{s.title}</h3>
              <p>{s.text}</p>
            </li>
          ))}
        </ol>
      </section>
      <div className="pc-info-row">
        <section id="ja-me-candidatei" className="pc-info-card">
          <h2 className="pc-sec-title"><span>Já me</span> candidatei</h2>
          <p>
            Não precisa de voltar a enviar a candidatura. Recebeu a confirmação por email com o dia
            e a hora do teste presencial: apresente-se nessa data com o BI. Se a sua candidatura
            avançar, a equipa de recrutamento entra em contacto consigo.
          </p>
        </section>
        <section id="contactos" className="pc-info-card">
          <h2 className="pc-sec-title"><span>Contactos</span></h2>
          <ul className="pc-contacts">
            <li><b>Telefone</b><a href="tel:+244941001111">941 001 111</a></li>
            <li><b>Email</b><a href="mailto:recrutamento@procenter.co.ao">recrutamento@procenter.co.ao</a></li>
            <li><b>Morada</b>Cassequel, Luanda</li>
          </ul>
          <p className="pc-note">As candidaturas são feitas apenas por esta página, não por email.</p>
        </section>
      </div>
    </div>
  );
}
