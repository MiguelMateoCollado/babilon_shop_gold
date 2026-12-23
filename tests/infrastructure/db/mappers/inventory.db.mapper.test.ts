import { describe, expect, it } from "bun:test";
import {
  mapDomainInventoryToUpsert,
  mapInventoryRowToDomain,
} from "../../../../src/infrastructure/db/mappers/inventory.db-mapper";

const NOW = new Date("2026-12-01T00:00:00.000Z");
const EXP = new Date("2026-12-10T00:00:00.000Z");
const UUID_LECHE = "01950a1b-7c3e-7000-8000-000000000002";

describe("inventory.db-mapper", () => {
  it("omite expirationDate y updatedAt en dominio cuando expirationDate es null", () => {
    const domain = mapInventoryRowToDomain({
      productId: UUID_LECHE,
      currentQuantity: 2,
      expirationDate: null,
      updatedAt: NOW,
    });

    expect(domain).toEqual({ productId: UUID_LECHE, currentQuantity: 2 });
    expect("expirationDate" in domain).toBe(false);
    expect("updatedAt" in domain).toBe(false);
  });

  it("conserva expirationDate y genera payload de upsert con null o fecha", () => {
    const withExp = mapInventoryRowToDomain({
      productId: UUID_LECHE,
      currentQuantity: 3,
      expirationDate: EXP,
      updatedAt: NOW,
    });

    expect(withExp.expirationDate).toEqual(EXP);
    expect(mapDomainInventoryToUpsert(withExp, NOW)).toEqual({
      productId: UUID_LECHE,
      currentQuantity: 3,
      expirationDate: EXP,
      updatedAt: NOW,
    });

    const withoutExp = mapDomainInventoryToUpsert(
      { productId: UUID_LECHE, currentQuantity: 1 },
      NOW,
    );
    expect(withoutExp.expirationDate).toBeNull();
  });
});
