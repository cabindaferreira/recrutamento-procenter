"use client";

/**
 * Procenter: every in-person test ever booked (past and future) in one list, with its state and
 * whether the "your test will be rescheduled" email has gone out.
 */
import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { clientFetch } from "@/lib/client-fetch";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { STATUS, type Booking } from "./tests-client";

const TZ = "Africa/Luanda";
const when = (iso: string) =>
  new Intl.DateTimeFormat("pt-PT", { timeZone: TZ, weekday: "short", day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }).format(new Date(iso));
const short = (iso: string) =>
  new Intl.DateTimeFormat("pt-PT", { timeZone: TZ, day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }).format(new Date(iso));

/** A booking still "Marcado" whose hour is gone: nobody recorded whether the candidate came. */
const isPastBooked = (b: Booking, now: number) => b.status === "booked" && new Date(b.slotAt).getTime() < now;

type Filter = "all" | "reschedule" | "upcoming" | "past" | "attended" | "missed" | "cancelled" | "email" | "noemail";

export function AllBookings({ canEdit }: { canEdit: boolean }) {
  const [rows, setRows] = useState<Booking[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>("all");
  const [q, setQ] = useState("");
  const now = Date.now();

  const load = useCallback(() => {
    setError(null);
    clientFetch<{ data: Booking[] }>("/test-bookings")
      .then((r) => setRows(r.data))
      .catch((e: Error) => setError(e.message));
  }, []);
  useEffect(() => { load(); }, [load]);

  const setStatus = async (b: Booking, status: Booking["status"]) => {
    try {
      await clientFetch(`/test-bookings/${b.id}`, { method: "PUT", body: JSON.stringify({ status }) });
      setRows((rs) => rs?.map((r) => (r.id === b.id ? { ...r, status } : r)) ?? rs);
    } catch (e) { toast.error((e as Error).message); }
  };

  const tests: Record<Filter, (b: Booking) => boolean> = {
    all: () => true,
    reschedule: (b) => b.status === "reschedule",
    upcoming: (b) => b.status === "booked" && !isPastBooked(b, now),
    past: (b) => isPastBooked(b, now),
    attended: (b) => b.status === "attended",
    missed: (b) => b.status === "missed",
    cancelled: (b) => b.status === "cancelled",
    email: (b) => Boolean(b.rescheduleEmailAt),
    noemail: (b) => !b.rescheduleEmailAt,
  };
  const FILTERS: [Filter, string][] = [
    ["all", "Todos"], ["reschedule", "A aguardar nova data"], ["upcoming", "Marcados (por vir)"],
    ["past", "Data passou, sem registo"], ["attended", "Compareceram"], ["missed", "Faltaram"], ["cancelled", "Cancelados"],
    ["email", "Email de reagendamento enviado"], ["noemail", "Sem email de reagendamento"],
  ];

  const sorted = useMemo(() => [...(rows ?? [])].sort((a, b) => new Date(b.slotAt).getTime() - new Date(a.slotAt).getTime()), [rows]);
  const needle = q.trim().toLowerCase();
  const shown = sorted.filter(tests[filter]).filter((b) =>
    !needle || `${b.firstName} ${b.lastName} ${b.email} ${b.phone ?? ""} ${b.jobTitle}`.toLowerCase().includes(needle));

  if (error) return <p className="px-6 text-sm text-red-600">{error}</p>;
  if (!rows) return <p className="px-6 flex items-center gap-2 text-sm text-slate-500"><Spinner className="size-4" /> A carregar…</p>;

  return (
    <div className="px-6 pb-10 pt-2 space-y-3">
      <div className="flex flex-wrap gap-1.5">
        {FILTERS.map(([k, t]) => {
          const n = sorted.filter(tests[k]).length;
          return (
            <button key={k} type="button" onClick={() => setFilter(k)}
              className={`rounded-full border px-3 py-1 text-xs font-medium ${filter === k ? "border-[#f91b28] bg-[#f91b28] text-white" : "border-slate-200 dark:border-neutral-700 text-slate-600 dark:text-neutral-300 hover:border-slate-400"}`}>
              {t} <span className="opacity-70">({n})</span>
            </button>
          );
        })}
      </div>
      <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Procurar por nome, email, telefone ou vaga" className="h-9 max-w-md" />

      <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-neutral-800">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 dark:bg-neutral-900 text-left text-xs font-semibold text-slate-600 dark:text-neutral-400">
            <tr>
              <th className="px-3 py-2.5">Candidato</th>
              <th className="px-3 py-2.5">Vaga</th>
              <th className="px-3 py-2.5">Data marcada</th>
              <th className="px-3 py-2.5">Estado do teste</th>
              <th className="px-3 py-2.5">Email de reagendamento</th>
              {canEdit && <th className="px-3 py-2.5 text-right">Alterar</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-neutral-800">
            {shown.length === 0 && (
              <tr><td colSpan={canEdit ? 6 : 5} className="px-3 py-8 text-center text-slate-500">Nenhuma marcação com este filtro.</td></tr>
            )}
            {shown.map((b) => {
              const past = new Date(b.slotAt).getTime() < now;
              const st = isPastBooked(b, now)
                ? { label: "Data passou, sem registo", cls: "bg-amber-50 text-amber-800 ring-1 ring-amber-200 dark:bg-amber-950 dark:text-amber-300 dark:ring-amber-900" }
                : STATUS[b.status];
              return (
                <tr key={b.id} className="align-top">
                  <td className="px-3 py-2.5">
                    <Link href={`/candidates/${b.candidateId}`} className="font-medium text-slate-900 dark:text-neutral-100 hover:underline">{b.firstName} {b.lastName}</Link>
                    <div className="text-xs text-slate-500 dark:text-neutral-400">{b.email}{b.phone && <> · <a href={`tel:${b.phone.replace(/\s/g, "")}`} className="hover:underline">{b.phone}</a></>}</div>
                    {b.candidateStatus === "rejected" && <span className="mt-1 inline-block rounded-full bg-red-50 px-2 py-0.5 text-[11px] font-medium text-red-700 dark:bg-red-950 dark:text-red-300">Candidato rejeitado</span>}
                  </td>
                  <td className="px-3 py-2.5 text-slate-700 dark:text-neutral-300">{b.jobTitle}</td>
                  <td className={`px-3 py-2.5 whitespace-nowrap ${past ? "text-slate-400" : "text-slate-900 dark:text-neutral-100"}`}>
                    <span className="first-letter:uppercase inline-block">{when(b.slotAt)}</span>
                    {past && <div className="text-[11px]">data já passou</div>}
                  </td>
                  <td className="px-3 py-2.5"><span className={`whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ${st.cls}`}>{st.label}</span></td>
                  <td className="px-3 py-2.5 whitespace-nowrap">
                    {b.rescheduleEmailAt
                      ? <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400">✓ Enviado em {short(b.rescheduleEmailAt)}</span>
                      : <span className="text-xs text-slate-400">Não enviado</span>}
                  </td>
                  {canEdit && (
                    <td className="px-3 py-2.5 text-right">
                      <select
                        aria-label="Alterar estado do teste"
                        value=""
                        onChange={(e) => { const v = e.target.value as Booking["status"]; if (v) void setStatus(b, v); }}
                        className="h-8 rounded-md border border-slate-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 px-2 text-xs"
                      >
                        <option value="">Alterar estado…</option>
                        {(["attended", "missed", "reschedule", "booked", "cancelled"] as const).filter((k) => k !== b.status).map((k) => (
                          <option key={k} value={k}>{k === "booked" ? "Marcado (repor)" : STATUS[k].label}</option>
                        ))}
                      </select>
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-slate-500 dark:text-neutral-400">
        &quot;A aguardar nova data&quot; = o teste foi desmarcado e o candidato espera que a Procenter lhe comunique um novo dia.
        Mudar o estado para &quot;A aguardar nova data&quot; não envia email ao candidato.
      </p>
    </div>
  );
}
