"use client";

/**
 * Procenter: in-person tests booked by applicants at the end of the application form.
 * A week at a time, grouped by day and hour, with attendance marks; admins also set the hours.
 */
import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { clientFetch } from "@/lib/client-fetch";
import { useRole } from "@/hooks/use-role";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Spinner } from "@/components/ui/spinner";
import { AllBookings } from "./all-bookings";

export type Booking = {
  id: number; slotAt: string; status: "booked" | "reschedule" | "attended" | "missed" | "cancelled";
  rescheduleEmailAt: string | null; bookedAt: string; candidateStatus: string;
  candidateId: number; firstName: string; lastName: string; email: string; phone: string | null;
  jobId: number; jobTitle: string;
};
type Schedule = {
  enabled: boolean; weekdays: number[]; hours: number[]; capacity: number; daysAhead: number;
  minNoticeHours: number; closedDays: string[]; location: string;
};

const TZ = "Africa/Luanda";
const fmt = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("pt-PT", { timeZone: TZ, ...o });
const dayLabel = (iso: string) => fmt({ weekday: "long", day: "numeric", month: "long" }).format(new Date(iso));
const hourLabel = (iso: string) => fmt({ hour: "2-digit", minute: "2-digit" }).format(new Date(iso));
const dayKey = (iso: string) => new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(iso));

/** Monday 00:00 Luanda of the week holding `d` (Luanda = UTC+1) */
function weekStart(d: Date): Date {
  const l = new Date(d.getTime() + 3600_000);
  const wd = (l.getUTCDay() + 6) % 7;
  return new Date(Date.UTC(l.getUTCFullYear(), l.getUTCMonth(), l.getUTCDate() - wd) - 3600_000);
}

export const STATUS: Record<Booking["status"], { label: string; cls: string }> = {
  booked: { label: "Marcado", cls: "bg-slate-100 text-slate-700 dark:bg-neutral-800 dark:text-neutral-300" },
  reschedule: { label: "A aguardar nova data", cls: "bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300" },
  attended: { label: "Compareceu", cls: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300" },
  missed: { label: "Faltou", cls: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300" },
  cancelled: { label: "Cancelado", cls: "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300" },
};
const WEEKDAYS = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];

export default function TestsClient() {
  const { isManager, isSuperAdmin } = useRole();
  const [start, setStart] = useState(() => weekStart(new Date()));
  const [rows, setRows] = useState<Booking[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showSettings, setShowSettings] = useState(false);
  const [view, setView] = useState<"all" | "week">("all");

  const end = useMemo(() => new Date(start.getTime() + 7 * 24 * 3600_000), [start]);
  const load = useCallback(() => {
    setError(null);
    clientFetch<{ data: Booking[] }>(`/test-bookings?from=${encodeURIComponent(start.toISOString())}&to=${encodeURIComponent(end.toISOString())}`)
      .then((r) => setRows(r.data))
      .catch((e: Error) => setError(e.message));
  }, [start, end]);
  useEffect(() => { setRows(null); load(); }, [load]);

  const setStatus = async (b: Booking, status: Booking["status"]) => {
    try {
      await clientFetch(`/test-bookings/${b.id}`, { method: "PUT", body: JSON.stringify({ status }) });
      setRows((rs) => rs?.map((r) => (r.id === b.id ? { ...r, status } : r)) ?? rs);
    } catch (e) { toast.error((e as Error).message); }
  };

  const days = useMemo(() => {
    const m = new Map<string, Map<string, Booking[]>>();
    for (const b of rows ?? []) {
      const d = dayKey(b.slotAt);
      const h = m.get(d) ?? new Map<string, Booking[]>();
      h.set(b.slotAt, [...(h.get(b.slotAt) ?? []), b]);
      m.set(d, h);
    }
    return [...m.entries()];
  }, [rows]);

  const active = (rows ?? []).filter((r) => r.status !== "cancelled" && r.status !== "reschedule").length;
  const weekText = `${fmt({ day: "numeric", month: "short" }).format(start)} – ${fmt({ day: "numeric", month: "short", year: "numeric" }).format(new Date(end.getTime() - 1))}`;

  return (
    <div className="flex flex-1 flex-col bg-white dark:bg-neutral-950">
      <div className="px-6 pt-4 pb-3 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-medium text-slate-900 dark:text-neutral-100 leading-none">Testes presenciais</h1>
          <p className="mt-1.5 text-sm text-slate-500 dark:text-neutral-400">Marcados pelos candidatos no fim do formulário de candidatura.</p>
        </div>
        {isSuperAdmin && (
          <Button variant="outline" size="sm" onClick={() => setShowSettings((v) => !v)}>
            {showSettings ? "Fechar horários" : "Dias e horários"}
          </Button>
        )}
      </div>

      {showSettings && isSuperAdmin && <ScheduleSettings onSaved={() => setShowSettings(false)} />}

      <div className="px-6 pb-2">
        <div className="inline-flex rounded-lg border border-slate-200 dark:border-neutral-800 p-0.5 text-sm">
          {([["all", "Todos os candidatos"], ["week", "Por semana"]] as const).map(([k, t]) => (
            <button key={k} type="button" onClick={() => setView(k)}
              className={`rounded-md px-3 py-1.5 font-medium ${view === k ? "bg-[#f91b28] text-white" : "text-slate-600 dark:text-neutral-400 hover:text-slate-900"}`}>{t}</button>
          ))}
        </div>
      </div>

      {view === "all" ? <AllBookings canEdit={isManager} /> : <>
      <div className="px-6 py-2 flex flex-wrap items-center gap-2">
        <Button variant="outline" size="sm" onClick={() => setStart(new Date(start.getTime() - 7 * 24 * 3600_000))}>← Semana anterior</Button>
        <Button variant="outline" size="sm" onClick={() => setStart(weekStart(new Date()))}>Esta semana</Button>
        <Button variant="outline" size="sm" onClick={() => setStart(new Date(start.getTime() + 7 * 24 * 3600_000))}>Semana seguinte →</Button>
        <span className="ml-2 text-sm font-medium text-slate-700 dark:text-neutral-300">{weekText}</span>
        <span className="text-sm text-slate-500 dark:text-neutral-400">· {active} {active === 1 ? "teste" : "testes"}</span>
      </div>

      <div className="px-6 pb-10 pt-2 space-y-6">
        {error && <p className="text-sm text-red-600">{error}</p>}
        {!rows && !error && <p className="flex items-center gap-2 text-sm text-slate-500"><Spinner className="size-4" /> A carregar…</p>}
        {rows && days.length === 0 && <p className="rounded-lg border border-dashed border-slate-300 dark:border-neutral-700 p-8 text-center text-sm text-slate-500">Sem testes marcados nesta semana.</p>}
        {days.map(([d, hours]) => (
          <section key={d} className="rounded-xl border border-slate-200 dark:border-neutral-800 overflow-hidden">
            <h2 className="bg-slate-50 dark:bg-neutral-900 px-4 py-2.5 text-sm font-semibold text-slate-900 dark:text-neutral-100 first-letter:uppercase">
              {dayLabel([...hours.keys()][0]!)}
            </h2>
            <div className="divide-y divide-slate-200 dark:divide-neutral-800">
              {[...hours.entries()].map(([at, list]) => (
                <div key={at} className="grid grid-cols-1 md:grid-cols-[80px_minmax(0,1fr)] gap-2 px-4 py-3">
                  <div className="text-sm font-semibold text-[#f91b28]">{hourLabel(at)}</div>
                  <ul className="space-y-2">
                    {list.map((b) => (
                      <li key={b.id} className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm">
                        <Link href={`/candidates/${b.candidateId}`} className="font-medium text-slate-900 dark:text-neutral-100 hover:underline">
                          {b.firstName} {b.lastName}
                        </Link>
                        <span className="text-slate-500 dark:text-neutral-400">{b.jobTitle}</span>
                        {b.phone && <a href={`tel:${b.phone.replace(/\s/g, "")}`} className="text-slate-500 dark:text-neutral-400 hover:underline">{b.phone}</a>}
                        <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${STATUS[b.status].cls}`}>{STATUS[b.status].label}</span>
                        {isManager && (
                          <span className="ml-auto flex flex-wrap gap-1.5">
                            {b.status !== "attended" && <Button size="sm" variant="outline" className="h-7" onClick={() => setStatus(b, "attended")}>Compareceu</Button>}
                            {b.status !== "missed" && <Button size="sm" variant="outline" className="h-7" onClick={() => setStatus(b, "missed")}>Faltou</Button>}
                            {b.status !== "cancelled" && <Button size="sm" variant="outline" className="h-7" onClick={() => setStatus(b, "cancelled")}>Cancelar</Button>}
                            {b.status !== "reschedule" && <Button size="sm" variant="outline" className="h-7" onClick={() => setStatus(b, "reschedule")}>Reagendar</Button>}
                            {b.status !== "booked" && <Button size="sm" variant="ghost" className="h-7" onClick={() => setStatus(b, "booked")}>Repor</Button>}
                          </span>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>
      </>}
    </div>
  );
}

function ScheduleSettings({ onSaved }: { onSaved: () => void }) {
  const [s, setS] = useState<Schedule | null>(null);
  const [hoursText, setHoursText] = useState("");
  const [closedText, setClosedText] = useState("");
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    clientFetch<{ data: Schedule }>("/test-bookings/schedule").then((r) => {
      setS(r.data);
      setHoursText(r.data.hours.join(", "));
      setClosedText(r.data.closedDays.join("\n"));
    }).catch((e: Error) => toast.error(e.message));
  }, []);
  if (!s) return <div className="px-6 py-3"><Spinner className="size-4" /></div>;

  const save = async () => {
    const hours = [...new Set(hoursText.split(/[,\s;]+/).filter(Boolean).map(Number))].filter((h) => Number.isInteger(h) && h >= 6 && h <= 20).sort((a, b) => a - b);
    const closedDays = closedText.split(/\s+/).filter((x) => /^\d{4}-\d{2}-\d{2}$/.test(x));
    if (!hours.length) { toast.error("Indique pelo menos uma hora (entre 6 e 20)."); return; }
    if (!s.weekdays.length) { toast.error("Escolha pelo menos um dia da semana."); return; }
    setSaving(true);
    try {
      await clientFetch("/test-bookings/schedule", { method: "PUT", body: JSON.stringify({ ...s, hours, closedDays }) });
      toast.success("Horários guardados");
      onSaved();
    } catch (e) { toast.error((e as Error).message); } finally { setSaving(false); }
  };
  const num = (k: "capacity" | "daysAhead" | "minNoticeHours") => (
    <Input type="number" value={s[k]} min={k === "minNoticeHours" ? 0 : 1} onChange={(e) => setS({ ...s, [k]: Number(e.target.value) })} className="h-9 w-28" />
  );
  const lbl = "text-xs font-medium text-slate-600 dark:text-neutral-400";
  return (
    <div className="mx-6 mb-3 rounded-xl border border-slate-200 dark:border-neutral-800 bg-slate-50/60 dark:bg-neutral-900/50 p-5 space-y-4">
      <label className="flex items-center gap-2 text-sm font-medium">
        <Checkbox checked={s.enabled} onCheckedChange={(v) => setS({ ...s, enabled: v === true })} />
        Pedir aos candidatos que marquem o teste no formulário
      </label>
      <div className="space-y-1.5">
        <p className={lbl}>Dias da semana</p>
        <div className="flex flex-wrap gap-3">
          {WEEKDAYS.map((w, i) => (
            <label key={w} className="flex items-center gap-1.5 text-sm">
              <Checkbox checked={s.weekdays.includes(i + 1)} onCheckedChange={(v) => setS({ ...s, weekdays: v === true ? [...s.weekdays, i + 1].sort() : s.weekdays.filter((x) => x !== i + 1) })} />
              {w}
            </label>
          ))}
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-1.5"><p className={lbl}>Horas de início (separadas por vírgulas)</p><Input value={hoursText} onChange={(e) => setHoursText(e.target.value)} className="h-9" placeholder="9, 10, 11, 14, 15" /></div>
        <div className="space-y-1.5"><p className={lbl}>Candidatos por horário</p>{num("capacity")}</div>
        <div className="space-y-1.5"><p className={lbl}>Dias úteis disponíveis</p>{num("daysAhead")}</div>
        <div className="space-y-1.5"><p className={lbl}>Antecedência mínima (horas)</p>{num("minNoticeHours")}</div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5"><p className={lbl}>Local do teste</p><Input value={s.location} onChange={(e) => setS({ ...s, location: e.target.value })} className="h-9" /></div>
        <div className="space-y-1.5"><p className={lbl}>Dias sem testes (feriados), um por linha, AAAA-MM-DD</p>
          <textarea value={closedText} onChange={(e) => setClosedText(e.target.value)} rows={3} className="w-full rounded-md border border-slate-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 px-3 py-2 text-sm" placeholder="2026-12-25" />
        </div>
      </div>
      <Button onClick={save} disabled={saving} className="bg-[#f91b28] hover:bg-[#e50613] text-white">{saving ? "A guardar…" : "Guardar horários"}</Button>
    </div>
  );
}
