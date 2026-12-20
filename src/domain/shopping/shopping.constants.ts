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