"use client";

import { toast } from "sonner";
import { Switch } from "@/components/ui/switch";
import { useAiSettings, useUpdateAiSettings } from "@/hooks/queries/use-settings";
import { useRole } from "@/hooks/use-role";
import { SettingsSection } from "./settings-section";

/** AI CV analysis switch. Off by default since CVs go to a third party */
export function AiAnalysisCard() {
  const { isSuperAdmin } = useRole();
  const { data, isPending, isError } = useAiSettings();
  const update = useUpdateAiSettings();

  const settings = data?.data;
  const configured = settings?.geminiConfigured ?? false;
  // On only when enabled and the server has a key
  const on = settings?.active ?? false;

  const handleChange = (next: boolean) =>
    update.mutate(next, {
      onSuccess: () => toast.success(next ? "Análise de CV por IA ativada" : "Análise de CV por IA desativada"),
      onError: (error) => toast.error(error.message || "Não foi possível alterar a definição"),
    });

  return (
    <SettingsSection
      title="Análise de CV por IA"
      description={
        <span id="ai-cv-analysis-note">
          Envia os CVs dos candidatos para o Google Gemini, que escreve um breve resumo com os pontos
          fortes e as lacunas de cada um.
        </span>
      }
    >
      <div className="flex items-start justify-between gap-6">
        <div className="min-w-0">
          <p className="text-sm leading-relaxed text-slate-800 dark:text-neutral-200">
            {isPending ? (
              "A verificar…"
            ) : isError ? (
              <span className="text-red-700 dark:text-red-400">Não foi possível carregar esta definição. Tente atualizar a página.</span>
            ) : !configured ? (
              <span className="font-medium text-amber-800 dark:text-amber-300">
                Adicione uma chave de API do Gemini para usar isto.{" "}
                <span className="font-normal text-slate-600 dark:text-neutral-400">
                  Defina <code className="rounded bg-slate-100 px-1 py-0.5 text-[13px] dark:bg-neutral-800">GEMINI_API_KEY</code>{" "}
                  no backend e reinicie-o.
                </span>
              </span>
            ) : on ? (
              "Ativada. Um CV é analisado quando um candidato se candidata ou quando o seu CV é substituído. As notas não fazem parte da pontuação do candidato."
            ) : (
              "Desativada. Nenhum CV é enviado para lado nenhum. As análises feitas anteriormente são mantidas, mas ocultas."
            )}
          </p>

          {!isSuperAdmin && !isPending && !isError && configured && (
            <p className="mt-2 text-xs text-slate-500 dark:text-neutral-400">
              Apenas um super administrador pode alterar isto.
            </p>
          )}
        </div>
        <Switch
          aria-label="Análise de CV por IA"
          aria-describedby="ai-cv-analysis-note"
          checked={on}
          disabled={isPending || isError || !configured || !isSuperAdmin || update.isPending}
          onCheckedChange={handleChange}
          className="mt-0.5 shrink-0 data-checked:bg-theme"
        />
      </div>
    </SettingsSection>
  );
}
