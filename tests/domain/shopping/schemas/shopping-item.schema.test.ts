import { describe, expect, it } from "bun:test";
import { ShoppingItemSchema } from "../../../../src/domain/shopping/schemas/shopping-item.schema";

const VALID_UUID = "01950a1b-7c3e-7000-8000-000000000001";

describe("ShoppingItemSchema", () => {
  it("acepta límites [1, 10] de puntuación y asigna status 'aprobado' por defecto", () => {
    const result = ShoppingItemSchema.safeParse({
      productId: VALID_UUID,
      netQuantity: 2,
      unitPrice: 400,
      priority: "ALTA",
      costBenefitScore: 10,
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.status).toBe("aprobado");
    }
  });

  it("rechaza puntuaciones fuera de [1, 10] o prioridad inválida", () => {
    expect(
      ShoppingItemSchema.safeParse({
        productId: VALID_UUID,
        netQuantity: 1,
        unitPrice: 100,
        priority: "MEDIA",
        costBenefitScore: 0.9,
      }).success,
    ).toBe(false);

    expect(
      ShoppingItemSchema.safeParse({
        productId: VALID_UUID,
        netQuantity: 1,
        unitPrice: 100,
        priority: "URGENTE",
        costBenefitScore: 10.1,
      }).success,
    ).toBe(false);
  });
});