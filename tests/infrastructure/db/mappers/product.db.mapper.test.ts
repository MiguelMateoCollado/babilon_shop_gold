import { describe, expect, it } from "bun:test";
import {
  mapDomainProductToInsert,
  mapDomainProductToUpdate,
  mapProductRowToDomain,
} from "../../../../src/infrastructure/db/mappers/product.db-mapper";

const NOW = new Date("2026-12-01T00:00:00.000Z");
const UUID_ARROZ = "01950a1b-7c3e-7000-8000-000000000001";

describe("product.db-mapper", () => {
  it("traduce ProductRow a dominio sin fugar createdAt ni updatedAt", () => {
    const row = {
      id: UUID_ARROZ,
      name: "Arroz 10 lb",
      functionalCategory: "granos",
      unitOfMeasure: "paquete" as const,
      unitPrice: 400,
      yieldDays: 15,
      impactLevel: "CRITICO" as const,
      createdAt: NOW,
      updatedAt: NOW,
    };

    const domain = mapProductRowToDomain(row);

    expect(domain).toEqual({
      id: UUID_ARROZ,
      name: "Arroz 10 lb",
      functionalCategory: "granos",
      unitOfMeasure: "paquete",
      unitPrice: 400,
      yieldDays: 15,
      impactLevel: "CRITICO",
    });
    expect("createdAt" in domain).toBe(false);
    expect("updatedAt" in domain).toBe(false);
  });

  it("genera payloads de insert y update correctamente", () => {
    const product = {
      id: UUID_ARROZ,
      name: "Arroz 10 lb",
      functionalCategory: "granos",
      unitOfMeasure: "paquete" as const,
      unitPrice: 400,
      yieldDays: 15,
      impactLevel: "CRITICO" as const,
    };

    expect(mapDomainProductToInsert(product)).toEqual(product);

    const updatePayload = mapDomainProductToUpdate(
      {
        name: "Arroz 10 lb Premium",
        functionalCategory: "granos",
        unitOfMeasure: "paquete",
        unitPrice: 450,
        yieldDays: 15,
        impactLevel: "CRITICO",
      },
      NOW,
    );

    expect(updatePayload.unitPrice).toBe(450);
    expect(updatePayload.updatedAt).toEqual(NOW);
  });
});
