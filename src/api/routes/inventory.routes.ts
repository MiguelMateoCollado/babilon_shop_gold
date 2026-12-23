import { Elysia } from "elysia";
import { InventoryItemSchema } from "../../domain/shopping/schemas/inventory.schema";
import type {
  InventoryRepository,
  ProductsRepository,
} from "../../infrastructure/db/repositories/types/repositories-types";
import { notFound } from "../errors/http-error";

export const createInventoryRoutes = (
  inventoryRepo: InventoryRepository,
  productsRepo: ProductsRepository,
) =>
  new Elysia({ name: "inventory-routes", prefix: "/api/inventory" })
    .get("/", async () => inventoryRepo.findAll())

    .put("/:productId", async ({ params, body }) => {
      const raw =
        typeof body === "object" && body !== null
          ? (body as Record<string, unknown>)
          : {};

      const parsed = InventoryItemSchema.parse({
        ...raw,
        productId: params.productId,
      });

      const product = await productsRepo.findById(parsed.productId);
      if (!product) {
        throw notFound(
          `No se puede registrar inventario: el producto ${parsed.productId} no existe`,
        );
      }

      return inventoryRepo.upsert(parsed);
    });
