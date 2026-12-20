import { describe, expect, it } from "bun:test";
import { InventoryItemSchema } from "../../../../src/domain/shopping/schemas/inventory.schema";

const VALID_UUID = "01950a1b-7c3e-7000-8000-000000000001";

describe("InventoryItemSchema", () => {
  it("acepta cantidad 0 y convierte fechas ISO a Date", () => {
    expect(
      InventoryItemSchema.safeParse({
        productId: VALID_UUID,
        currentQuantity: 0,
      }).success,
    ).toBe(true);

    const withDate = InventoryItemSchema.safeParse({
      productId: VALID_UUID,
      currentQuantity: 2,
      expirationDate: "2026-12-31",
    });
    expect(withDate.success).toBe(true);
    if (withDate.success) {
      expect(withDate.data.expirationDate).toBeInstanceOf(Date);
    }
  });

  it("rechaza cantidades negativas o fechas inválidas", () => {
    expect(
      InventoryItemSchema.safeParse({
        productId: VALID_UUID,
        currentQuantity: -1,
      }).success,
    ).toBe(false);

    expect(
      InventoryItemSchema.safeParse({
        productId: VALID_UUID,
        currentQuantity: 1,
        expirationDate: "no-es-fecha",
      }).success,
    ).toBe(false);
  });
});