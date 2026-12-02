"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { HugeiconsIcon } from "@hugeicons/react";
import { LinkSquare01Icon, CheckmarkCircle02Icon } from "@hugeicons/core-free-icons";

import { browserApiUrl } from "@/lib/api-url";
import { useCompany, useSetApplicationFormStyle } from "@/hooks/queries/use-company";
import { useRole } from "@/hooks/use-role";
import { APPLICATION_FORM_STYLES, type ApplicationFormStyle } from "@/lib/application-form-styles";

/* Small drawings of each look, so the cards read at a glance */
const bar = (w: string, extra = "") => <div className={`h-2 rounded-full bg-slate-200 dark:bg-neutral-700 ${extra}`} style={{ width: w }} />;
const field = (extra = "") => <div className={`h-5 rounded-md border border-slate-200 dark:border-neutral-700 bg-slate-50 dark:bg-neutral-800 ${extra}`} />;
const chip = (on = false) => <div className={`h-4 w-10 rounded-full ${on ? "bg-[#f91b28]" : "border border-slate-300 dark:border-neutral-600"}`} />;

function Preview({ style }: { style: ApplicationFormStyle }) {
  switch (style) {
    case "classic":
      return (
        <div className="space-y-2.5">
          {bar("30%")}{field()}{bar("45%")}{field()}
          {bar("55%")}
          <div className="space-y-1.5">{[0, 1, 2].map((i) => <div key={i} className="flex items-center gap-1.5"><div className="size-2.5 rounded-full border border-slate-400" />{bar(`${30 + i * 8}%`)}</div>)}</div>
        </div>
      );
    case "cards":
      return (
        <div className="space-y-2">
          {[1, 2].map((n) => (
            <div key={n} className="rounded-lg border border-slate-200 dark:border-neutral-700 p-2 space-y-1.5">
              <div className="flex items-center gap-1.5"><div className="grid size-3.5 place-items-center rounded-full bg-[#fdecec] text-[7px] text-[#f91b28]">{n}</div>{bar("35%")}</div>
              {n === 1 ? <div className="grid grid-cols-2 gap-1.5">{field()}{field()}</div> : <div className="flex gap-1">{chip(true)}{chip()}{chip()}</div>}
            </div>
          ))}
        </div>
      );
    case "steps":
      return (
        <div className="space-y-2.5">
          <div className="flex gap-1">{[1, 1, 0, 0].map((on, i) => <div key={i} className={`h-1.5 flex-1 rounded-full ${on ? "bg-[#f91b28]" : "bg-slate-200 dark:bg-neutral-700"}`} />)}</div>
          {bar("40%", "!h-3")}{field()}{field()}
          <div className="flex justify-between pt-1"><div className="h-4 w-12 rounded-full border border-slate-300 dark:border-neutral-600" /><div className="h-4 w-14 rounded-full bg-[#f91b28]" /></div>
        </div>
      );
    case "conversation":
      return (
        <div className="space-y-2.5">
          <div className="h-1 rounded-full bg-slate-200 dark:bg-neutral-700"><div className="h-full w-1/3 rounded-full bg-[#f91b28]" /></div>
          {bar("75%", "!h-3.5 !bg-slate-300 dark:!bg-neutral-600")}
          {["A", "B", "C"].map((l, i) => (
            <div key={l} className={`flex items-center gap-1.5 rounded-md border px-1.5 py-1 ${i === 1 ? "border-[#f91b28] bg-[#fdecec] dark:bg-[#2a1012]" : "border-slate-200 dark:border-neutral-700"}`}>
              <div className={`grid size-3.5 place-items-center rounded text-[7px] font-semibold ${i === 1 ? "bg-[#f91b28] text-white" : "border border-slate-300 text-slate-500"}`}>{l}</div>{bar(`${35 + i * 10}%`)}
            </div>
          ))}
        </div>
      );
    case "sidebar":
      return (
        <div className="grid grid-cols-[38%_1fr] gap-2">
          <div className="rounded-md bg-[#f91b28] p-2 space-y-1.5">
            <div className="h-2 w-4/5 rounded-full bg-white/80" />
            {[1, 1, 0].map((on, i) => <div key={i} className="flex items-center gap-1"><div className={`size-2 rounded-full border border-white ${on ? "bg-white" : ""}`} /><div className="h-1.5 flex-1 rounded-full bg-white/50" /></div>)}
          </div>
          <div className="space-y-1.5">
            <div className="grid grid-cols-2 gap-1">{field()}{field()}</div>
            <div className="flex h-4 overflow-hidden rounded-md border border-slate-300 dark:border-neutral-600"><div className="flex-1" /><div className="flex-1 border-l border-slate-300 dark:border-neutral-600" /><div className="flex-1 bg-slate-800 dark:bg-neutral-200" /></div>
            <div className="h-4 w-14 rounded-full bg-[#f91b28]" />
          </div>
        </div>
      );
  }
}

/** Procenter: Modelos → Formulário de candidatura. Pick the look of the public application form. */
export function ApplicationFormStyles() {
  const { data, isLoading } = useCompany();
  const setStyle = useSetApplicationFormStyle();
  const { isSuperAdmin } = useRole();
  const active = (data?.data?.applicationFormStyle ?? "classic") as ApplicationFormStyle;
  const [previewJobId, setPreviewJobId] = useState<number | null>(null);

  useEffect(() => {
    fetch(`${browserApiUrl()}/public/jobs`)
      .then((r) => (r.ok ? r.json() : null))
      .then((b: { data?: { id: number }[] } | null) => setPreviewJobId(b?.data?.[0]?.id ?? null))
      .catch(() => setPreviewJobId(null));
  }, []);

  const choose = (style: ApplicationFormStyle, label: string) =>
    setStyle.mutate(style, {
      onSuccess: () => toast.success(`Modelo "${label}" ativado em todas as vagas`),
      onError: (e) => toast.error(e.message || "Não foi possível mudar o modelo"),
    });

  return (
    <div className="px-6 py-5 space-y-5">
      <div className="max-w-3xl">
        <h2 className="text-base font-medium text-slate-900 dark:text-neutral-100">Formulário de candidatura</h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-neutral-400">
          Escolha o aspeto do formulário que os candidatos preenchem na página de cada vaga. A mudança aplica-se logo a todas as vagas.
          As perguntas, o CV e as respostas recebidas são os mesmos em todos os modelos.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {APPLICATION_FORM_STYLES.map((s) => {
          const on = s.value === active;
          const pending = setStyle.isPending && setStyle.variables === s.value;
          return (
            <div key={s.value}
              className={`flex flex-col rounded-xl border bg-white dark:bg-neutral-900 overflow-hidden ${on ? "border-[#f91b28] ring-2 ring-[#f91b28]/20" : "border-slate-300 dark:border-neutral-700"}`}>
              <div className="bg-slate-50 dark:bg-neutral-950 border-b border-slate-200 dark:border-neutral-800 p-4">
                <div className="mx-auto max-w-[230px] rounded-lg bg-white dark:bg-neutral-900 p-3 shadow-sm"><Preview style={s.value} /></div>
              </div>
              <div className="flex flex-1 flex-col gap-3 p-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-medium text-slate-900 dark:text-neutral-100">{s.label}</h3>
                  {on && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#fdecec] dark:bg-[#2a1012] px-2 py-0.5 text-xs font-medium text-[#f91b28]">
                      <HugeiconsIcon icon={CheckmarkCircle02Icon} className="size-3.5" /> Em uso
                    </span>
                  )}
                </div>
                <p className="flex-1 text-sm text-slate-600 dark:text-neutral-400">{s.description}</p>
                <div className="flex flex-wrap gap-2">
                  {isSuperAdmin && !on && (
                    <button type="button" disabled={setStyle.isPending || isLoading} onClick={() => choose(s.value, s.label)}
                      className="h-8 rounded-md bg-[var(--theme-color)] hover:bg-[var(--theme-color-hover)] px-3 text-sm font-medium text-white disabled:opacity-60 cursor-pointer">
                      {pending ? "A ativar…" : "Usar este modelo"}
                    </button>
                  )}
                  {previewJobId && (
                    <a href={`/careers/${previewJobId}?modelo=${s.value}#apply-form`} target="_blank" rel="noopener noreferrer"
                      className="inline-flex h-8 items-center gap-1.5 rounded-md border border-slate-300 dark:border-neutral-700 px-3 text-sm text-slate-700 dark:text-neutral-200 hover:bg-slate-100 dark:hover:bg-neutral-800">
                      <HugeiconsIcon icon={LinkSquare01Icon} className="size-3.5" /> Pré-visualizar
                    </a>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
