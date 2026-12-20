import { describe, expect, it } from "bun:test";
import dayjs from "dayjs";
import { calculateNetDemand } from "../../../src/domain/engines/demand.engine";
import type { InventoryItem, Product } from "../../../src/domain/shopping.types";

const CYCLE_START = dayjs("2026-12-01");

const UUID_ARROZ = "01950a1b-7c3e-7000-8000-000000000001";
const UUID_LECHE = "01950a1b-7c3e-7000-8000-000000000002";
const UUID_DETERGENTE = "01950a1b-7c3e-7000-8000-000000000003";
const UUID_HUEVOS = "01950a1b-7c3e-7000-8000-000000000004";
const UUID_POLLO = "01950a1b-7c3e-7000-8000-000000000005";

describe("demand.engine — calculateNetDemand", () => {
  it("CA-02: calcula demanda neta exacta con vencimiento y redondeo según unidad", () => {
    const products: Product[] = [
      {
        id: UUID_ARROZ,
        name: "Arroz 5 lb",
        functionalCategory: "granos",
        unitOfMeasure: "paquete",
        unitPrice: 200,
        yieldDays: 7.5,
        impactLevel: "CRITICO",
      },
      {
        id: UUID_LECHE,
        name: "Leche entera",
        functionalCategory: "lacteos",
        unitOfMeasure: "litro",
        unitPrice: 85,
        yieldDays: 5,
        impactLevel: "CRITICO",
      },
    ];

    const inventory: InventoryItem[] = [
      {
        productId: UUID_LECHE,
        currentQuantity: 2,
        expirationDate: dayjs("2026-12-04").toDate(), // vence en 3 días -> 3/5 = 0.6 L útiles
      },
    ];

    const result = calculateNetDemand(products, inventory, 15, CYCLE_START);

    const arroz = result[0];
    const leche = result[1];

    expect(arroz?.grossDemand).toBe(2);
    expect(arroz?.usefulInventory).toBe(0);
    expect(arroz?.netQuantity).toBe(2);
    expect(arroz?.isCoveredByInventory).toBe(false);

    expect(leche?.grossDemand).toBe(3);
    expect(leche?.usefulInventory).toBe(0.6);
    expect(leche?.netQuantity).toBe(2.4);
    expect(leche?.coveragePercent).toBe(20);
    expect(leche?.isCoveredByInventory).toBe(false);
  });

  it("devuelve demanda neta 0 y marca cobertura completa cuando el inventario cubre el ciclo", () => {
    const products: Product[] = [
      {
        id: UUID_DETERGENTE,
        name: "Detergente líquido",
        functionalCategory: "limpieza",
        unitOfMeasure: "unidad",
        unitPrice: 1100,
        yieldDays: 30,
        impactLevel: "OPERATIVO",
      },
    ];

    const inventory: InventoryItem[] = [
      {
        productId: UUID_DETERGENTE,
        currentQuantity: 1,
      },
    ];

    const [detergente] = calculateNetDemand(products, inventory, 15, CYCLE_START);

    expect(detergente?.grossDemand).toBe(0.5);
    expect(detergente?.usefulInventory).toBe(1);
    expect(detergente?.netQuantity).toBe(0);
    expect(detergente?.coveragePercent).toBe(100);
    expect(detergente?.isCoveredByInventory).toBe(true);
  });

  it("redondea hacia arriba unidades indivisibles (unidad/paquete) y mantiene decimales en libra", () => {
    const products: Product[] = [
      {
        id: UUID_HUEVOS,
        name: "Cartón de huevos",
        functionalCategory: "proteinas",
        unitOfMeasure: "unidad",
        unitPrice: 250,
        yieldDays: 6, // 15 / 6 = 2.5 -> 2.5 - 1 = 1.5 -> ceil = 2
        impactLevel: "CRITICO",
      },
      {
        id: UUID_POLLO,
        name: "Pechuga de pollo",
        functionalCategory: "proteinas",
        unitOfMeasure: "libra",
        unitPrice: 140,
        yieldDays: 6, // 15 / 6 = 2.5 -> 2.5 - 1 = 1.5 lb
        impactLevel: "CRITICO",
      },
    ];

    const inventory: InventoryItem[] = [
      { productId: UUID_HUEVOS, currentQuantity: 1 },
      { productId: UUID_POLLO, currentQuantity: 1 },
    ];

    const [huevos, pollo] = calculateNetDemand(
      products,
      inventory,
      15,
      CYCLE_START,
    );

    expect(huevos?.netQuantity).toBe(2);
    expect(pollo?.netQuantity).toBe(1.5);
  });

  it("descarta por completo inventario vencido en o antes de cycleStartDate", () => {
    const products: Product[] = [
      {
        id: UUID_LECHE,
        name: "Leche entera",
        functionalCategory: "lacteos",
        unitOfMeasure: "litro",
        unitPrice: 85,
        yieldDays: 5,
        impactLevel: "CRITICO",
      },
    ];

    const inventory: InventoryItem[] = [
      {
        productId: UUID_LECHE,
        currentQuantity: 3,
        expirationDate: dayjs("2026-12-01").toDate(), // vence hoy
      },
    ];

    const [leche] = calculateNetDemand(products, inventory, 15, CYCLE_START);

    expect(leche?.usefulInventory).toBe(0);
    expect(leche?.netQuantity).toBe(3);
  });

  it("no muta los arreglos de entrada (inmutabilidad)", () => {
    const products: readonly Product[] = Object.freeze([
      Object.freeze({
        id: UUID_ARROZ,
        name: "Arroz 10 lb",
        functionalCategory: "granos",
        unitOfMeasure: "paquete",
        unitPrice: 400,
        yieldDays: 15,
        impactLevel: "CRITICO",
      }),
    ]);

    const inventory: readonly InventoryItem[] = Object.freeze([
      Object.freeze({
        productId: UUID_ARROZ,
        currentQuantity: 0,
      }),
    ]);

    const result = calculateNetDemand(products, inventory, 15, CYCLE_START);
    expect(result).toHaveLength(1);
    expect(result[0]?.netQuantity).toBe(1);
  });
});