import type { InventoryItem } from "../../../domain/shopping/shopping.types";
import type { InventoryRow, NewInventoryRow } from "../schema/inventory.table";

export const mapInventoryRowToDomain = ({
  updatedAt: _updatedAt,
  expirationDate,
  ...item
}: InventoryRow): InventoryItem => ({
  ...item,
  ...(expirationDate ? { expirationDate } : {}),
});

export const mapDomainInventoryToUpsert = (
  { expirationDate, ...item }: InventoryItem,
  now: Date = new Date(),
): NewInventoryRow => ({
  ...item,
  expirationDate: expirationDate ?? null,
  updatedAt: now,
});
