import dayjs, { type ConfigType } from "dayjs";
import Decimal from "decimal.js";
import { INDIVISIBLE_UNITS } from "../shopping.constants";
import type {
  InventoryItem,
  Product,
  UnitOfMeasure,
} from "../shopping.types";
import type { DemandCalculationItem } from "./demand.types";

const QUANTITY_DECIMALS = 2;
const COVERAGE_DECIMALS = 1;

const isIndivisibleUnit = (unit: UnitOfMeasure): boolean =>
  (INDIVISIBLE_UNITS as readonly string[]).includes(unit);

const getDaysUntil = (startDate: ConfigType, endDate: ConfigType): number =>
  dayjs(endDate)
    .startOf("day")
    .diff(dayjs(startDate).startOf("day"), "day");

const roundQuantity = (value: Decimal): number =>
  value
    .toDecimalPlaces(QUANTITY_DECIMALS, Decimal.ROUND_HALF_UP)
    .toNumber();

const resolveNetQuantity = (
  rawNetDemand: Decimal,
  unitOfMeasure: UnitOfMeasure,
): number => {
  if (rawNetDemand.isZero()) {
    return 0;
  }

  return isIndivisibleUnit(unitOfMeasure)
    ? rawNetDemand.ceil().toNumber()
    : roundQuantity(rawNetDemand);
};

const resolveCoveragePercent = (
  grossDemand: Decimal,
  usefulInventory: Decimal,
): number => {
  if (grossDemand.isZero()) {
    return 100;
  }

  return Decimal.min(100, usefulInventory.dividedBy(grossDemand).times(100))
    .toDecimalPlaces(COVERAGE_DECIMALS, Decimal.ROUND_HALF_UP)
    .toNumber();
};

export const calculateUsefulInventory = (
  inventoryItem: InventoryItem | undefined,
  yieldDays: number,
  cycleStartDate: ConfigType,
): number => {
  if (!inventoryItem || inventoryItem.currentQuantity <= 0) {
    return 0;
  }

  const currentQty = new Decimal(inventoryItem.currentQuantity);

  if (!inventoryItem.expirationDate) {
    return roundQuantity(currentQty);
  }

  const daysUntilExpiration = getDaysUntil(
    cycleStartDate,
    inventoryItem.expirationDate,
  );

  if (daysUntilExpiration <= 0) {
    return 0;
  }

  const maxConsumable = new Decimal(daysUntilExpiration).dividedBy(yieldDays);
  return roundQuantity(Decimal.min(currentQty, maxConsumable));
};

export const mapProductToNetDemand = (
  product: Product,
  inventoryItem: InventoryItem | undefined,
  horizonDays: number,
  cycleStartDate: ConfigType,
): DemandCalculationItem => {
  const grossDemandDecimal = new Decimal(horizonDays).dividedBy(
    product.yieldDays,
  );
  const usefulInventory = calculateUsefulInventory(
    inventoryItem,
    product.yieldDays,
    cycleStartDate,
  );
  const usefulInventoryDecimal = new Decimal(usefulInventory);
  const rawNetDemand = Decimal.max(
    0,
    grossDemandDecimal.minus(usefulInventoryDecimal),
  );
  const netQuantity = resolveNetQuantity(rawNetDemand, product.unitOfMeasure);

  return {
    product,
    grossDemand: roundQuantity(grossDemandDecimal),
    usefulInventory,
    netQuantity,
    coveragePercent: resolveCoveragePercent(
      grossDemandDecimal,
      usefulInventoryDecimal,
    ),
    isCoveredByInventory: netQuantity === 0,
  };
};

export const mapProductsToNetDemand = (
  products: readonly Product[],
  inventory: readonly InventoryItem[],
  horizonDays: number,
  cycleStartDate: ConfigType,
): readonly DemandCalculationItem[] => {
  const inventoryByProductId = new Map<string, InventoryItem>(
    inventory.map((item) => [item.productId, item]),
  );

  return products.map((product) =>
    mapProductToNetDemand(
      product,
      inventoryByProductId.get(product.id),
      horizonDays,
      cycleStartDate,
    ),
  );
};