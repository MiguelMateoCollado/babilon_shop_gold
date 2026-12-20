import type { ImpactLevel, PriorityBlock } from "../shopping.types";

export const IMPACT_SCORES: Readonly<Record<ImpactLevel, number>> = {
  CRITICO: 10,
  OPERATIVO: 7,
  PRESCINDIBLE: 2,
};

export const COST_BENEFIT_WEIGHTS = {
  EFFICIENCY: 0.7,
  IMPACT: 0.3,
} as const;

export const COST_DAILY_REFERENCE_RD = 50 as const;

export const IMPACT_TO_DEFAULT_BLOCK: Readonly<
  Record<ImpactLevel, PriorityBlock>
> = {
  CRITICO: "ALTA",
  OPERATIVO: "MEDIA",
  PRESCINDIBLE: "BAJA",
};