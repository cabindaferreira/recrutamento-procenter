import type { IntegrationStatus } from "@/hooks/queries/use-integrations";

export type IntegrationState = "connected" | "not_connected" | "coming_soon";

export type Integration = {
  /** Provider name from the API */
  key: "google_meet" | "zoom" | "teams";
  name: string;
  description: string;
  logo: string;
  /** False for apps not available yet */
  available: boolean;
};

export const VIDEO_MEETING_INTEGRATIONS: Integration[] = [
  {
    key: "google_meet",
    name: "Google Meet",
    description:
      "Adiciona cada uma das suas entrevistas ao seu Google Calendar e convida o candidato. Cria uma ligação do Google Meet quando é pedida.",
    logo: "/integrations/meet.webp",
    available: true,
  },
  {
    key: "zoom",
    name: "Zoom",
    description: "Cria automaticamente uma reunião Zoom para cada entrevista agendada.",
    logo: "/integrations/zoom.webp",
    available: false,
  },
  {
    key: "teams",
    name: "Microsoft Teams",
    description: "Cria automaticamente uma reunião Teams para cada entrevista agendada.",
    logo: "/integrations/teams.webp",
    available: false,
  },
];

/** Status for one integration */
export function stateOf(
  integration: Pick<Integration, "key" | "available">,
  statuses: IntegrationStatus[] | undefined,
): { state: IntegrationState; accountEmail: string | null } {
  if (!integration.available) return { state: "coming_soon", accountEmail: null };
  const status = statuses?.find((s) => s.provider === integration.key);
  return status?.connected
    ? { state: "connected", accountEmail: status.accountEmail }
    : { state: "not_connected", accountEmail: null };
}
