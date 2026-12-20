import { isLessThan } from "../../shared/money/money.comparisons";
import {
  multiplyMoney,
  subtractMoney,
} from "../../shared/money/money.operations";
import type { ScoredShoppingItem } from "../scoring/scoring.types";
import type { Product } from "../shopping.types";
import type { FunctionalSubstitutionSuggestion } from "./optimization.types";

const findCheapestSubstitute = (
  item: ScoredShoppingItem,
  catalog: readonly Product[],
): Product | undefined =>
  catalog
    .filter(
      (product) =>
        product.id !== item.productId &&
        product.functionalCategory.toLowerCase() ===
          item.functionalCategory.toLowerCase() &&
        isLessThan(product.unitPrice, item.unitPrice),
    )
    .sort((a, b) => a.unitPrice - b.unitPrice)[0];

export const suggestFunctionalSubstitutions = (
  items: readonly ScoredShoppingItem[],
  catalog: readonly Product[],
): readonly FunctionalSubstitutionSuggestion[] =>
  items
    .filter((item) => item.status === "aprobado" && item.netQuantity > 0)
    .flatMap((item) => {
      const substituteProduct = findCheapestSubstitute(item, catalog);
      if (!substituteProduct) {
        return [];
      }

      const savingsPerUnit = subtractMoney(
        item.unitPrice,
        substituteProduct.unitPrice,
      );

      return [
        {
          originalItem: item,
          substituteProduct,
          savingsPerUnit,
          totalSavings: multiplyMoney(savingsPerUnit, item.netQuantity),
        },
      ];
    });