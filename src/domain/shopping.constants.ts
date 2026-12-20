// --- Catálogos cerrados ---

export const PRIORITY_BLOCKS = ["ALTA", "MEDIA", "BAJA"] as const;

export const UNITS_OF_MEASURE = [
  "unidad",
  "paquete",
  "libra",
  "gramo",
  "litro",
] as const;

export const INDIVISIBLE_UNITS = ["unidad", "paquete"] as const;

export const IMPACT_LEVELS = ["CRITICO", "OPERATIVO", "PRESCINDIBLE"] as const;

export const SHOPPING_ITEM_STATUSES = [
  "aprobado",
  "podado",
  "sustituido",
  "pospuesto",
] as const;

export const DEFAULT_SHOPPING_ITEM_STATUS = "aprobado" as const;

export const DEFICIT_STRATEGIES = [
  "poda_secuencial",
  "reduccion_proporcional",
] as const;

export const DEFAULT_DEFICIT_STRATEGY = "poda_secuencial" as const;

export const CASCADE_STATUSES = [
  "DEFICIT_CRITICO",
  "DEFICIT_OPERATIVO",
  "SOBRANTE",
] as const;

// --- Límites de validación y reglas financieras ---

export const PRICE_BUFFER_LIMITS = {
  MIN_PERCENT: 0,
  MAX_PERCENT: 5,
  DEFAULT_PERCENT: 3,
} as const;

export const COST_BENEFIT_SCORE_LIMITS = {
  MIN: 1,
  MAX: 10,
} as const;

export const SURPLUS_DISTRIBUTION_LIMITS = {
  MIN_PERCENT: 0,
  MAX_PERCENT: 100,
  REQUIRED_TOTAL_PERCENT: 100,
} as const;

// --- Parámetros configurables de los motores (RNF-04) ---

export const IMPACT_SCORES = {
  CRITICO: 10,
  OPERATIVO: 7,
  PRESCINDIBLE: 2,
} as const;

export const COST_BENEFIT_WEIGHTS = {
  EFFICIENCY: 0.7,
  IMPACT: 0.3,
} as const;

export const COST_DAILY_REFERENCE_RD = 50 as const;

export const DIAGNOSTIC_THRESHOLDS = {
  VITAL_PRESSURE_ALERT_PERCENT: 65,
  PARETO_ANCHOR_PERCENT: 50,
} as const;

export const OPTIMIZATION_THRESHOLDS = {
  TEMPORAL_DECOUPLING_MIN_COVERAGE_PERCENT: 60,
  TEMPORAL_DECOUPLING_MAX_COVERAGE_PERCENT: 70,
} as const;