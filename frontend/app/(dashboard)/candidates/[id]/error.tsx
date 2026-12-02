"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";

export default function CandidateError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex flex-col items-center justify-center h-full min-h-[400px] gap-4">
      <h2 className="text-lg font-semibold">Não foi possível carregar o candidato</h2>
      <p className="text-sm text-muted-foreground max-w-sm text-center">
        Ocorreu um erro ao carregar este candidato. Tente novamente ou volte atrás.
      </p>
      <Button onClick={reset} variant="outline">
        Tentar novamente
      </Button>
    </div>
  );
}
