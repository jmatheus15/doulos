/** Etapas da jornada do discípulo, marcadas pelo líder com a data (ADR 0044). A ordem é a da caminhada. */
export const JOURNEY_STEPS = [
  { id: "faith", label: "Começou a caminhar com Jesus" },
  { id: "baptism", label: "Batismo" },
  { id: "serving", label: "Começou a servir" },
  { id: "discipling", label: "Começou a discipular alguém" },
] as const;

export type JourneyStep = (typeof JOURNEY_STEPS)[number]["id"];

export const journeyLabel = (id: string) => JOURNEY_STEPS.find((s) => s.id === id)?.label ?? id;
