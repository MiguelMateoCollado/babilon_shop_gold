import { describe, expect, it } from "bun:test";
import type { DemandCalculationItem } from "../../../src/domain/engines/demand.engine";
import {
  calculateCostBenefitScore,
  calculateDailyCost,
  scoreAndGroupItems,
} from "../../../src/domain/engines/scoring.engine";
import type { Product } from "../../../src/domain/shopping.types";

const UUID_ARROZ = "01950a1b-7c3e-7000-8000-000000000001";
const UUID_DETERGENTE = "01950a1b-7c3e-7000-8000-000000000002";
const UUID_SALSA = "01950a1b-7c3e-7000-8000-000000000003";
const UUID_REFRESCO = "01950a1b-7c3e-7000-8000-000000000004";
const UUID_EMPATE_A = "01950a1b-7c3e-7000-8000-000000000005";
const UUID_EMPATE_B = "01950a1b-7c3e-7000-8000-000000000006";

const makeDemandItem = (
  product: Product,
  netQuantity: number,
  coveragePercent = 0,
): DemandCalculationItem => ({
  product,
  grossDemand: netQuantity,
  usefulInventory: 0,
  netQuantity,
  coveragePercent,
  isCoveredByInventory: netQuantity === 0,
});

describe("scoring.engine — calculateCostBenefitScore", () => {
  it("asigna puntajes más altos a productos vitales y de bajo costo diario frente a prescindibles caros", () => {
    const arrozScore = calculateCostBenefitScore({
      unitPrice: 400,
      yieldDays: 15,
      impactLevel: "CRITICO",
    });
    const detergenteScore = calculateCostBenefitScore({
      unitPrice: 1100,
      yieldDays: 30,
      impactLevel: "OPERATIVO",
    });
    const refrescoScore = calculateCostBenefitScore({
      unitPrice: 550,
      yieldDays: 4,
      impactLevel: "PRESCINDIBLE",
    });

    expect(calculateDailyCost(400, 15)).toBe(26.67);
    expect(arrozScore).toBeGreaterThan(detergenteScore);
    expect(detergenteScore).toBeGreaterThan(refrescoScore);
    expect(arrozScore).toBeLessThanOrEqual(10);
    expect(refrescoScore).toBeGreaterThanOrEqual(1);
  });

  it("devuelve el puntaje máximo (10) cuando el precio unitario es 0", () => {
    const freeItemScore = calculateCostBenefitScore({
      unitPrice: 0,
      yieldDays: 10,
      impactLevel: "PRESCINDIBLE",
    });

    expect(freeItemScore).toBe(10);
  });

  it("mantiene siempre el resultado estrictamente acotado en [1, 10]", () => {
    const extremeExpensive = calculateCostBenefitScore({
      unitPrice: 50000,
      yieldDays: 1,
      impactLevel: "PRESCINDIBLE",
    });
    const extremeCheap = calculateCostBenefitScore({
      unitPrice: 1,
      yieldDays: 365,
      impactLevel: "CRITICO",
    });

    expect(extremeExpensive).toBeGreaterThanOrEqual(1);
    expect(extremeCheap).toBeLessThanOrEqual(10);
  });
});

describe("scoring.engine — scoreAndGroupItems", () => {
  it("separa ítems cubiertos por inventario y agrupa en ALTA, MEDIA y BAJA ordenados de mayor a menor score", () => {
    const arroz: Product = {
      id: UUID_ARROZ,
      name: "Arroz 10 lb",
      functionalCategory: "granos",
      unitOfMeasure: "paquete",
      unitPrice: 400,
      yieldDays: 15,
      impactLevel: "CRITICO",
    };
    const detergente: Product = {
      id: UUID_DETERGENTE,
      name: "Detergente Galón",
      functionalCategory: "limpieza",
      unitOfMeasure: "unidad",
      unitPrice: 1100,
      yieldDays: 30,
      impactLevel: "OPERATIVO",
    };
    const salsa: Product = {
      id: UUID_SALSA,
      name: "Salsa gourmet",
      functionalCategory: "condimentos",
      unitOfMeasure: "unidad",
      unitPrice: 650,
      yieldDays: 20,
      impactLevel: "PRESCINDIBLE",
    };
    const refresco: Product = {
      id: UUID_REFRESCO,
      name: "Refrescos y jugos",
      functionalCategory: "bebidas",
      unitOfMeasure: "paquete",
      unitPrice: 550,
      yieldDays: 4,
      impactLevel: "PRESCINDIBLE",
    };

    const grouped = scoreAndGroupItems(
      [
        makeDemandItem(salsa, 1),
        makeDemandItem(detergente, 1),
        makeDemandItem(arroz, 0, 100), // cubierto por inventario
        makeDemandItem(refresco, 1),
      ],
      {
        priorityOverrides: {
          [UUID_SALSA]: "MEDIA", // override explícito para colocarla en MEDIA
        },
      },
    );

    expect(grouped.coveredByInventory).toHaveLength(1);
    expect(grouped.coveredByInventory[0]?.product.id).toBe(UUID_ARROZ);

    expect(grouped.ALTA).toHaveLength(0);
    expect(grouped.MEDIA).toHaveLength(2);
    expect(grouped.MEDIA[0]?.productId).toBe(UUID_DETERGENTE);
    expect(grouped.MEDIA[1]?.productId).toBe(UUID_SALSA);
    expect(grouped.MEDIA[0]!.costBenefitScore).toBeGreaterThan(
      grouped.MEDIA[1]!.costBenefitScore,
    );

    expect(grouped.BAJA).toHaveLength(1);
    expect(grouped.BAJA[0]?.productId).toBe(UUID_REFRESCO);
  });

  it("desempata de forma determinista priorizando mayor rendimiento en días cuando el score es idéntico", () => {
    // Ambos tienen costo diario = 50 (100/2 y 500/10) y mismo impacto -> idéntico score
    const itemCorto: Product = {
      id: UUID_EMPATE_A,
      name: "Producto A",
      functionalCategory: "hogar",
      unitOfMeasure: "unidad",
      unitPrice: 100,
      yieldDays: 2,
      impactLevel: "OPERATIVO",
    };
    const itemLargo: Product = {
      id: UUID_EMPATE_B,
      name: "Producto B",
      functionalCategory: "hogar",
      unitOfMeasure: "unidad",
      unitPrice: 500,
      yieldDays: 10,
      impactLevel: "OPERATIVO",
    };

    const grouped = scoreAndGroupItems([
      makeDemandItem(itemCorto, 1),
      makeDemandItem(itemLargo, 1),
    ]);

    expect(grouped.MEDIA).toHaveLength(2);
    expect(grouped.MEDIA[0]?.costBenefitScore).toBe(
      grouped.MEDIA[1]?.costBenefitScore,
    );
    expect(grouped.MEDIA[0]?.productId).toBe(UUID_EMPATE_B);
    expect(grouped.MEDIA[1]?.productId).toBe(UUID_EMPATE_A);
  });
});