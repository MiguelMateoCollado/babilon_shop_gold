import { describe, expect, it } from "bun:test";
import { ShoppingCycleInputSchema } from "../../../../src/domain/shopping/schemas/cycle.schema";

describe("ShoppingCycleInputSchema", () => {
  it("acepta el escenario maestro (buffer 0%, reparto 30/70) y aplica defaults", () => {
    const master = ShoppingCycleInputSchema.safeParse({
      budgetCap: 8000,
      horizonDays: 15,
      priceBufferPercent: 0,
      savingsPercent: 30,
      debtPercent: 70,
    });
    expect(master.success).toBe(true);
    if (master.success) {
      expect(master.data.deficitStrategy).toBe("poda_secuencial");
    }

    const withDefaults = ShoppingCycleInputSchema.safeParse({
      budgetCap: 8000,
      horizonDays: 15,
      savingsPercent: 0,
      debtPercent: 100,
    });
    expect(withDefaults.success).toBe(true);
    if (withDefaults.success) {
      expect(withDefaults.data.priceBufferPercent).toBe(3);
    }
  });

  it("CA-01: rechaza porcentajes que no sumen 100% y buffers fuera de [0, 5]", () => {
    expect(
      ShoppingCycleInputSchema.safeParse({
        budgetCap: 8000,
        horizonDays: 15,
        savingsPercent: 40,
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

    expect(
      ShoppingCycleInputSchema.safeParse({
        budgetCap: 0,
        horizonDays: 15.5,
        savingsPercent: 30,
        debtPercent: 70,
      }).success,
    ).toBe(false);
  });
});