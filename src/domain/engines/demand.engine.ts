import dayjs, { type ConfigType } from "dayjs";
import Decimal from "decimal.js";
import { INDIVISIBLE_UNITS } from "../shopping.constants";
import type {
  InventoryItem,
  Product,
  UnitOfMeasure,
} from "../shopping.types";

const QUANTITY_DECIMALS = 2;

export interface DemandCalculationItem {
  readonly product: Product;
  readonly grossDemand: number;
  readonly usefulInventory: number;
  readonly netQuantity: number;
  readonly coveragePercent: number;
  readonly isCoveredByInventory: boolean;
}

const isIndivisibleUnit = (unit: UnitOfMeasure): boolean => {
  return (INDIVISIBLE_UNITS as readonly string[]).includes(unit);
};

const getDaysBetween = (startDate: ConfigType, endDate: ConfigType): number => {
  return dayjs(endDate)
    .startOf("day")
    .diff(dayjs(startDate).startOf("day"), "day");
};

const roundQuantity = (value: Decimal): number => {
  return value.toDecimalPlaces(QUANTITY_DECIMALS, Decimal.ROUND_HALF_UP).toNumber();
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

  const daysUntilExpiration = getDaysBetween(
    cycleStartDate,
    inventoryItem.expirationDate,
  );

  if (daysUntilExpiration <= 0) {
    return 0;
  }

  const maxConsumableBeforeExpiration = new Decimal(daysUntilExpiration).dividedBy(
    yieldDays,
  );

  return roundQuantity(Decimal.min(currentQty, maxConsumableBeforeExpiration));
};

export const calculateProductNetDemand = (
  product: Product,
  inventoryItem: InventoryItem | undefined,
  horizonDays: number,
  cycleStartDate: ConfigType,
): DemandCalculationItem => {
  const grossDemandDecimal = new Decimal(horizonDays).dividedBy(product.yieldDays);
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

  const netQuantity = rawNetDemand.isZero()
    ? 0
    : isIndivisibleUnit(product.unitOfMeasure)
      ? rawNetDemand.ceil().toNumber()
      : roundQuantity(rawNetDemand);

  const rawCoveragePercent = grossDemandDecimal.isZero()
    ? 100
    : usefulInventoryDecimal.dividedBy(grossDemandDecimal).times(100);

  const coveragePercent = Decimal.min(100, rawCoveragePercent)
    .toDecimalPlaces(1, Decimal.ROUND_HALF_UP)
    .toNumber();

  return {
    product,
    grossDemand: roundQuantity(grossDemandDecimal),
    usefulInventory,
    netQuantity,
    coveragePercent,
    isCoveredByInventory: netQuantity === 0,
  };
};

export const calculateNetDemand = (
  products: readonly Product[],
  inventory: readonly InventoryItem[],
  horizonDays: number,
  cycleStartDate: ConfigType,
): DemandCalculationItem[] => {
  const inventoryByProductId = new Map<string, InventoryItem>(
    inventory.map((item) => [item.productId, item]),
  );

  return products.map((product) =>
    calculateProductNetDemand(
      product,
      inventoryByProductId.get(product.id),
      horizonDays,
      cycleStartDate,
    ),
  );
};