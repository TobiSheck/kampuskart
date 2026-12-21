import care from "@/assets/cat-care.webp.asset.json";
import frozen from "@/assets/cat-frozen.webp.asset.json";
import groceries from "@/assets/cat-groceries.webp.asset.json";
import household from "@/assets/cat-household.webp.asset.json";
import meals from "@/assets/cat-meals.webp.asset.json";
import produce from "@/assets/cat-produce.webp.asset.json";
import snacks from "@/assets/cat-snacks.webp.asset.json";
import type { CategoryId } from "@/lib/pricing";

// One small square photo per category (400 x 400), used on category tiles and as the
// stand-in when a product has no photo of its own.
export const CATEGORY_IMAGES: Record<CategoryId, string> = {
  groceries: groceries.url,
  "cooked-meals": meals.url,
  "fresh-produce": produce.url,
  "personal-care": care.url,
  "frozen-foods": frozen.url,
  "snacks-drinks": snacks.url,
  household: household.url,
};

export function categoryImage(id: string): string | null {
  return (CATEGORY_IMAGES as Record<string, string | undefined>)[id] ?? null;
}
