import type { Product } from "../../../domain/shopping/shopping.types";
import type { NewProductRow, ProductRow } from "../schema/products.table";

export const mapProductRowToDomain = ({
  createdAt: _createdAt,
  updatedAt: _updatedAt,
  ...product
}: ProductRow): Product => product;

export const mapDomainProductToInsert = (product: Product): NewProductRow => ({
  ...product,
});

export const mapDomainProductToUpdate = (
  product: Omit<Product, "id">,
  now: Date = new Date(),
): Omit<NewProductRow, "id" | "createdAt"> => ({
  ...product,
  updatedAt: now,
});
