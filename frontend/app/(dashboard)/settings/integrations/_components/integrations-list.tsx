"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  ConfirmDeleteDialog,
  ConfirmDeleteName,
} from "@/components/ui/confirm-delete-dialog";
import {
  useDisconnectGoogle,
  useGoogleAuthorizeUrl,
  useIntegrationStatus,
  type IntegrationStatus,
} from "@/hooks/queries/use-integrations";
import { IntegrationRow } from "./integration-row";
import { VIDEO_MEETING_INTEGRATIONS, stateOf } from "../_lib/integrations";

export function IntegrationsList({ initialStatus }: { initialStatus: IntegrationStatus[] | null }) {
  const status = useIntegrationStatus(initialStatus ?? undefined);
  const authorizeUrl = useGoogleAuthorizeUrl();
  const disconnect = useDisconnectGoogle();
  const [confirmDisconnect, setConfirmDisconnect] = useState(false);

  const statuses = status.data?.data;
  const google = stateOf(VIDEO_MEETING_INTEGRATIONS[0], statuses);

  const connect = () =>
    authorizeUrl.mutate(undefined, {
      onSuccess: (res) => {
        window.location.href = res.data.url;
      },
      onError: () => toast.error("Não foi possível iniciar a ligação ao Google. Tente novamente."),
    });

  const handleDisconnect = () =>
    disconnect.mutate(undefined, {
      onSuccess: () => {
        setConfirmDisconnect(false);
        toast.success("Google Meet desligado");
      },
      onError: () => toast.error("Não foi possível desligar. Tente novamente."),
    });

  if (status.isError && !statuses) {
    return (
      <div
        role="alert"
        className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-300 bg-red-50 px-5 py-4 dark:border-red-900/50 dark:bg-red-950/25"
      >
        <p className="text-sm font-medium text-red-800 dark:text-red-300">
          Não foi possível carregar as suas ligações.
        </p>
        <Button variant="cancel" className="h-8 px-3 text-sm" onClick={() => status.refetch()}>
          Tentar novamente
        </Button>
      </div>
    );
  }

  return (
    <section className="overflow-hidden rounded-lg border border-slate-300 bg-white dark:border-neutral-700 dark:bg-neutral-900">
      <header className="border-b border-slate-300 px-5 py-4 sm:px-6 dark:border-neutral-700">
        <h2 className="text-base font-semibold text-slate-900 dark:text-neutral-100">Reuniões por vídeo</h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-neutral-400">
Aplicações que criam uma ligação de reunião para cada entrevista que agenda.
        </p>
      </header>

      <ul className="divide-y divide-slate-300 dark:divide-neutral-700">
        {VIDEO_MEETING_INTEGRATIONS.map((integration) => {
          const { state, accountEmail } = stateOf(integration, statuses);
          return (
            <IntegrationRow
              key={integration.key}
              integration={integration}
              state={state}
              accountEmail={accountEmail}
              isConnecting={authorizeUrl.isPending}
              onConnect={connect}
              onDisconnect={() => setConfirmDisconnect(true)}
            />
          );
        })}
      </ul>

      <ConfirmDeleteDialog
        open={confirmDisconnect}
        title="Desligar o Google Meet?"
        description={
          <>
            <ConfirmDeleteName>{google.accountEmail ?? "A sua conta Google"}</ConfirmDeleteName>{" "}
            deixará de poder criar ligações de reunião, e não será escolhido como
            entrevistador para novas entrevistas no Google Meet. As ligações já enviadas continuam a funcionar, mas os
            respetivos eventos de calendário não podem ser cancelados aqui.
          </>
        }
        confirmLabel="Desligar"
        pendingLabel="A desligar"
        isPending={disconnect.isPending}
        onClose={() => setConfirmDisconnect(false)}
        onConfirm={handleDisconnect}
      />
    </section>
  );
}
