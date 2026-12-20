import { describe, expect, it } from "bun:test";
import { ProductSchema } from "../../../../src/domain/shopping/schemas/product.schema";

const VALID_UUID = "01950a1b-7c3e-7000-8000-000000000001";

describe("ProductSchema", () => {
  it("acepta producto válido y aplica trim a nombre y categoría", () => {
    const result = ProductSchema.safeParse({
      id: VALID_UUID,
      name: "  Arroz Selecto 10 lb  ",
      functionalCategory: "  granos  ",
      unitOfMeasure: "paquete",
      unitPrice: 400,
      yieldDays: 15,
      impactLevel: "CRITICO",
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.name).toBe("Arroz Selecto 10 lb");
      expect(result.data.functionalCategory).toBe("granos");
    }
  });

  it("rechaza UUID inválido, rendimiento <= 0 o precio negativo", () => {
    expect(
      ProductSchema.safeParse({
        id: "arroz-1",
        name: "Arroz",
        functionalCategory: "granos",
        unitOfMeasure: "paquete",
        unitPrice: 400,
        yieldDays: 15,
      }).success,
    ).toBe(false);

    expect(
      ProductSchema.safeParse({
        id: VALID_UUID,
        name: "Arroz",
        functionalCategory: "granos",
        unitOfMeasure: "paquete",
        unitPrice: -1,
        yieldDays: 0,
      }).success,
    ).toBe(false);
  });
});