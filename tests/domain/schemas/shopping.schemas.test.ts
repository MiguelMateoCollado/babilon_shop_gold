import { describe, expect, it } from "bun:test";
import {
  InventoryItemSchema,
  ProductSchema,
  ShoppingCycleInputSchema,
  ShoppingItemSchema,
} from "../../../src/domain/schemas/shopping.schemas";

const VALID_UUID = "01950a1b-7c3e-7000-8000-000000000001";

describe("ShoppingCycleInputSchema", () => {
  it("acepta el escenario maestro con margen en 0% y reparto 30/70", () => {
    const result = ShoppingCycleInputSchema.safeParse({
      budgetCap: 8000,
      horizonDays: 15,
      priceBufferPercent: 0,
      savingsPercent: 30,
      debtPercent: 70,
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.deficitStrategy).toBe("poda_secuencial");
    }
  });

  it("aplica el margen de variación por defecto (3%) y acepta el límite superior (5%)", () => {
    const withDefault = ShoppingCycleInputSchema.safeParse({
      budgetCap: 8000,
      horizonDays: 15,
      savingsPercent: 0,
      debtPercent: 100,
    });
    expect(withDefault.success).toBe(true);
    if (withDefault.success) {
      expect(withDefault.data.priceBufferPercent).toBe(3);
    }

    const atMax = ShoppingCycleInputSchema.safeParse({
      budgetCap: 8000,
      horizonDays: 15,
      priceBufferPercent: 5,
      savingsPercent: 50,
      debtPercent: 50,
    });
    expect(atMax.success).toBe(true);
  });

  it("rechaza márgenes fuera de rango (-0.1% o 5.1%)", () => {
    expect(
      ShoppingCycleInputSchema.safeParse({
        budgetCap: 8000,
        horizonDays: 15,
        priceBufferPercent: -0.1,
        savingsPercent: 30,
        debtPercent: 70,
      }).success,
    ).toBe(false);

    expect(
      ShoppingCycleInputSchema.safeParse({
        budgetCap: 8000,
        horizonDays: 15,
        priceBufferPercent: 5.1,
        savingsPercent: 30,
        debtPercent: 70,
      }).success,
    ).toBe(false);
  });

  it("CA-01: rechaza porcentajes de reparto que no sumen exactamente 100%", () => {
    const overHundred = ShoppingCycleInputSchema.safeParse({
      budgetCap: 8000,
      horizonDays: 15,
      savingsPercent: 40,
      debtPercent: 70,
    });
    expect(overHundred.success).toBe(false);

    const underHundred = ShoppingCycleInputSchema.safeParse({
      budgetCap: 8000,
      horizonDays: 15,
      savingsPercent: 20,
      debtPercent: 60,
    });
    expect(underHundred.success).toBe(false);
  });

  it("rechaza presupuesto <= 0 u horizonte no entero", () => {
    expect(
      ShoppingCycleInputSchema.safeParse({
        budgetCap: 0,
        horizonDays: 15,
        savingsPercent: 30,
        debtPercent: 70,
      }).success,
    ).toBe(false);

    expect(
      ShoppingCycleInputSchema.safeParse({
        budgetCap: 8000,
        horizonDays: 15.5,
        savingsPercent: 30,
        debtPercent: 70,
      }).success,
    ).toBe(false);
  });
});

describe("ProductSchema", () => {
  it("acepta un producto válido y limpia espacios en nombre y categoría", () => {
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

  it("rechaza UUID inválido, yieldDays = 0, precio negativo o nombre vacío", () => {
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
        unitPrice: 400,
        yieldDays: 0,
      }).success,
    ).toBe(false);

    expect(
      ProductSchema.safeParse({
        id: VALID_UUID,
        name: "   ",
        functionalCategory: "granos",
        unitOfMeasure: "paquete",
        unitPrice: -10,
        yieldDays: 15,
      }).success,
    ).toBe(false);
  });
});

describe("InventoryItemSchema", () => {
  it("acepta cantidad 0 sin fecha y convierte fechas ISO válidas", () => {
    const emptyStock = InventoryItemSchema.safeParse({
      productId: VALID_UUID,
      currentQuantity: 0,
    });
    expect(emptyStock.success).toBe(true);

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
        expirationDate: "fecha-invalida",
      }).success,
    ).toBe(false);
  });
});

describe("ShoppingItemSchema", () => {
  it("acepta un ítem válido en los límites de score (1 y 10) con estado por defecto 'aprobado'", () => {
    const minScore = ShoppingItemSchema.safeParse({
      productId: VALID_UUID,
      netQuantity: 2,
      unitPrice: 400,
      priority: "ALTA",
      costBenefitScore: 1,
    });
    expect(minScore.success).toBe(true);
    if (minScore.success) {
      expect(minScore.data.status).toBe("aprobado");
    }

    const maxScore = ShoppingItemSchema.safeParse({
      productId: VALID_UUID,
      netQuantity: 0,
      unitPrice: 0,
      priority: "BAJA",
      costBenefitScore: 10,
    });
    expect(maxScore.success).toBe(true);
  });

  it("rechaza score fuera de [1, 10] o prioridad inexistente", () => {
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