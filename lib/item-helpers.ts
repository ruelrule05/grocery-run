import type { Item } from "@/lib/db/types";

export function itemNeedsReorder(item: Item): boolean {
  return item.pantryQuantity <= item.reorderLevel;
}