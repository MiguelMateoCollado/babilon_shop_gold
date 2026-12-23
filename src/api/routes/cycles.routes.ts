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

const UuidParamSchema = z.uuid("El identificador debe ser un UUID válido");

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

    .post("/simulate", async ({ body }) => executePlan(body))

    .post("", async ({ body, set }): Promise<CreateCycleResponse> => {
      const plan = await executePlan(body);
      const cycle = await cyclesRepo.createFromPlan(plan);

      set.status = 201;
      return { cycle, plan };
    });
};
