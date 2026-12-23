import { Elysia } from "elysia";
import type { AppDependencies } from "./types/app.types";
import { errorHandlerPlugin } from "./middlewares/error.handler";
import { createInventoryRoutes } from "./routes/inventory.routes";
import { createProductsRoutes } from "./routes/products.routes";
import { createCyclesRoutes } from "./routes/cycles.routes";
export const createApp = (deps: AppDependencies) =>
  new Elysia({ name: "babilonia-compras-api" })
    .use(errorHandlerPlugin)
    .get("/health", () => ({
      status: "ok",
      timestamp: new Date().toISOString(),
    }))
    .use(createProductsRoutes(deps.productsRepo))
    .use(createInventoryRoutes(deps.inventoryRepo, deps.productsRepo))
    .use(
      createCyclesRoutes(
        deps.cyclesRepo,
        deps.productsRepo,
        deps.inventoryRepo,
      ),
    );

export type App = ReturnType<typeof createApp>;
