import { Suspense } from "react";
import { serverFetch } from "@/lib/server-fetch";
import type { IntegrationStatus } from "@/hooks/queries/use-integrations";
import { IntegrationsList } from "./_components/integrations-list";
import { OAuthCallbackToast } from "./_components/oauth-callback-toast";

export default async function SettingsIntegrationsPage() {
  // The list handles load errors
  let initialStatus: IntegrationStatus[] | null = null;
  try {
    initialStatus = (await serverFetch<{ data: IntegrationStatus[] }>("/integrations/status")).data;
  } catch {
    initialStatus = null;
  }

  return (
    <div className="flex flex-1 flex-col bg-slate-50/70 dark:bg-neutral-950">
      <Suspense fallback={null}>
        <OAuthCallbackToast />
      </Suspense>

      <div className="flex-1 overflow-y-auto px-4 py-6 sm:px-8 sm:py-8">
        <div className="space-y-6">
          <header>
            <h1 className="text-2xl font-medium leading-none text-slate-900 dark:text-neutral-100">
              Integrações
            </h1>
            <p className="mt-2 text-sm text-slate-500 dark:text-neutral-400">
              Ligue as suas próprias contas para que as suas entrevistas apareçam no seu calendário, com uma ligação de reunião.
            </p>
          </header>

          <p className="rounded-lg border border-slate-300 bg-white px-5 py-4 text-sm leading-relaxed text-slate-700 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-300">
            Estas ligações são pessoais. Cada pessoa que realiza entrevistas liga a sua própria conta.
            Quando uma entrevista fica com hora marcada, é adicionada ao calendário do entrevistador escolhido
            para ela, e o candidato é convidado. Um entrevistador que não tenha ligado uma conta
            não recebe nenhuma entrada no calendário. O candidato continua a receber os detalhes por email.
          </p>

          <IntegrationsList initialStatus={initialStatus} />
        </div>
      </div>
    </div>
  );
}
