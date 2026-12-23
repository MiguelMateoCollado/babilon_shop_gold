import { Elysia } from "elysia";
import { z } from "zod";
import { ProductSchema } from "../../domain/shopping/schemas/product.schema";
import type { ProductsRepository } from "../../infrastructure/db/repositories/types/repositories-types";
import { notFound } from "../errors/http-error";

const UuidParamSchema = z.uuid("El identificador debe ser un UUID válido");
const UpdateProductSchema = ProductSchema.omit({ id: true });

export const createProductsRoutes = (productsRepo: ProductsRepository) =>
  new Elysia({ name: "products-routes", prefix: "/api/products" })
    .get("/", async () => productsRepo.findAll())

    .get("/:id", async ({ params }) => {
      const id = UuidParamSchema.parse(params.id);
      const product = await productsRepo.findById(id);

      if (!product) {
        throw notFound(`Producto ${id} no encontrado`);
      }
      return product;
    })

    .post("/", async ({ body, set }) => {
      const raw =
        typeof body === "object" && body !== null
          ? (body as Record<string, unknown>)
          : {};

      const parsed = ProductSchema.parse({
        id: Bun.randomUUIDv7(),
        ...raw,
      });

      const created = await productsRepo.create(parsed);
      set.status = 201;
      return created;
    })

    .put("/:id", async ({ params, body }) => {
      const id = UuidParamSchema.parse(params.id);
      const data = UpdateProductSchema.parse(body);
      const updated = await productsRepo.update(id, data);

      if (!updated) {
        throw notFound(`Producto ${id} no encontrado`);
      }
      return updated;
    })

    .delete("/:id", async ({ params, set }) => {
      const id = UuidParamSchema.parse(params.id);
      const removed = await productsRepo.remove(id);

      if (!removed) {
        throw notFound(`Producto ${id} no encontrado`);
      }
      set.status = 204;
      return null;
    });
