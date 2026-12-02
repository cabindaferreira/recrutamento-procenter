"use client";

import { useJobDeleteSummary } from "@/hooks/queries/use-jobs";

const plural = (count: number, word: string) =>
  `${count} ${word}${count === 1 ? "" : "s"}`;

/** Says what else goes with the jobs: deleting one deletes its candidates and offers */
export function JobDeleteImpact({ ids, enabled }: { ids: number[]; enabled: boolean }) {
  const { data, isPending, isError } = useJobDeleteSummary(ids, enabled);

  let text = "Todos os seus candidatos, CVs e propostas também serão eliminados.";
  if (!isError && isPending) text = "A contar o que será eliminado com ela…";
  if (data) {
    const { candidates, offers } = data.data;
    text =
      candidates === 0 && offers === 0
        ? "Nenhum candidato ou proposta será eliminado com ela."
        : `Isto também elimina ${plural(candidates, "candidato")}, com os seus CVs e histórico, e ${plural(offers, "proposta")}.`;
  }

  return (
    <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300">
      {text}
    </p>
  );
}
