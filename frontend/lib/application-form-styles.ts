/** Procenter: looks the public application form can take. Chosen in Modelos → Formulário de candidatura. */
export const APPLICATION_FORM_STYLES = [
  {
    value: "classic",
    label: "Clássico",
    description: "O formulário original: todos os campos numa coluna, com botões de escolha pequenos.",
  },
  {
    value: "cards",
    label: "Cartões",
    description: "Tudo numa página, organizado em blocos numerados. As escolhas são botões grandes, fáceis de tocar.",
  },
  {
    value: "steps",
    label: "Passo a passo",
    description: "Dividido em etapas com barra de progresso: Dados e CV, Sobre si, Sobre a vaga e Rever antes de enviar.",
  },
  {
    value: "conversation",
    label: "Uma pergunta de cada vez",
    description: "Estilo conversa: uma pergunta por ecrã, em letra grande. Escolhe-se com um toque e avança sozinho.",
  },
  {
    value: "sidebar",
    label: "Painel lateral",
    description: "Painel vermelho fixo com a vaga e as secções que se vão marcando; campos e escolhas lado a lado.",
  },
] as const;

export type ApplicationFormStyle = (typeof APPLICATION_FORM_STYLES)[number]["value"];

export function isApplicationFormStyle(v: unknown): v is ApplicationFormStyle {
  return typeof v === "string" && APPLICATION_FORM_STYLES.some((s) => s.value === v);
}
