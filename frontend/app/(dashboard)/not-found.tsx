import Link from "next/link";
import { NotFoundState } from "@/components/not-found-state";
import { Button } from "@/components/ui/button";

export default function DashboardNotFound() {
  return (
    <NotFoundState
      title="Página não encontrada"
      description="Esta página não existe, ou a ligação está desatualizada ou mal escrita."
    >
      <Button size="lg" render={<Link href="/" />}>
        Voltar à visão geral
      </Button>
      <Button size="lg" variant="cancel" render={<Link href="/jobs" />}>
        Ver vagas
      </Button>
    </NotFoundState>
  );
}
