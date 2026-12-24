import { Elysia } from "elysia";
import { z } from "zod";
import { addMoney, sumMoney } from "../../domain/shared/money/money.operations";
import { planShoppingCycle } from "../../domain/shopping/shopping.service";
import type {
  CyclesRepository,
  InventoryRepository,
  ProductsRepository,
} from "../../infrastructure/db/repositories/types/repositories-types";
import { notFound, validationError } from "../errors/http-error";
import type {
  CreateCycleResponse,
  CycleExecutionBody,
  CyclesImpactResponse,
} from "./types/cycles-routes.types";
import type { PurchasePatchBody } from "./types/checklist-routes.types";
const UuidParamSchema = z.uuid("El identificador debe ser un UUID válido");
const PurchaseBodySchema = z.object({
  isPurchased: z.boolean(),
});
const parseExecutionBody = (body: unknown): CycleExecutionBody => {
  if (typeof body !== "object" || body === null) {
    return {};
  }

  const record = body as Record<string, unknown>;
  // Permite enviar { cycle: { ... }, substituteCatalog, ... } o el objeto cycle directo
  if ("cycle" in record) {
    return record as CycleExecutionBody;
  }

  return { cycle: record };
};

export const createCyclesRoutes = (
  cyclesRepo: CyclesRepository,
  productsRepo: ProductsRepository,
  inventoryRepo: InventoryRepository,
) => {
  const executePlan = async (body: unknown) => {
    const parsedBody = parseExecutionBody(body);
    const [products, inventory, history] = await Promise.all([
      productsRepo.findAll(),
      inventoryRepo.findAll(),
      cyclesRepo.getSurplusHistory(),
    ]);

    const result = planShoppingCycle({
      cycle: parsedBody.cycle,
      products,
      inventory,
      substituteCatalog: parsedBody.substituteCatalog,
      scoringOptions: parsedBody.scoringOptions,
      applyFunctionalSubstitutions: parsedBody.applyFunctionalSubstitutions,
      history,
    });

    if (!result.ok) {
      throw validationError(
        "Los parámetros del ciclo de compra no son válidos",
        result.errors,
      );
    }

    return result.data;
  };

  return new Elysia({ name: "cycles-routes", prefix: "/api/cycles" })
    .get("", async () => cyclesRepo.findAll())
    .get("/active", async () => {
      const active = await cyclesRepo.findLatestActiveChecklist();
      if (!active) {
        throw notFound("No existe un ciclo confirmado activo");
      }
      return active;
    })
    .get("/impact", async (): Promise<CyclesImpactResponse> => {
      const history = await cyclesRepo.getSurplusHistory();
      const accumulatedSavings = sumMoney(
        history.map((entry) => entry.savingsAmount),
      );
      const accumulatedDebt = sumMoney(
        history.map((entry) => entry.debtAmount),
      );

      return {
        totalCycles: history.length,
        accumulatedSavings,
        accumulatedDebt,
        totalAccumulatedSurplus: addMoney(accumulatedSavings, accumulatedDebt),
        history,
      };
    })

    .get("/:id", async ({ params }) => {
      const id = UuidParamSchema.parse(params.id);
      const cycle = await cyclesRepo.findByIdWithItems(id);

      if (!cycle) {
        throw notFound(`Ciclo de compra ${id} no encontrado`);
      }

      return cycle;
    })
    .patch(
      "/:cycleId/items/:itemId/purchase",
      async ({ params, body }) => {
        const cycleId = UuidParamSchema.parse(params.cycleId);
        const itemId = UuidParamSchema.parse(params.itemId);
        const parsedBody: PurchasePatchBody = PurchaseBodySchema.parse(body);

        const updated = await cyclesRepo.updateItemPurchaseState(
          cycleId,
          itemId,
          parsedBody.isPurchased,
        );

        if (!updated) {
          throw notFound(
            `Ítem ${itemId} no encontrado en el ciclo ${cycleId}`,
          );
        }

        return updated;
      },
    )
    .post("/simulate", async ({ body }) => executePlan(body))

    .post("", async ({ body, set }): Promise<CreateCycleResponse> => {
      const plan = await executePlan(body);
      const cycle = await cyclesRepo.createFromPlan(plan);

      set.status = 201;
      return { cycle, plan };
    });
};
