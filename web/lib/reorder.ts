import { getDb } from "@/lib/db/database";
import type { Item } from "@/lib/db/types";
import * as items from "@/lib/db/repositories/items";
import * as shoppingList from "@/lib/db/repositories/shopping-list";

/** Purchases at or above this count count as “often bought”. */
export const OFTEN_BOUGHT_MIN_PURCHASES = 2;

export async function countPurchasesByItem(): Promise<Map<string, number>> {
  const db = getDb();
  const lines = await db.receiptLines.filter((line) => line.itemId != null).toArray();
  const counts = new Map<string, number>();
  for (const line of lines) {
    if (!line.itemId) continue;
    counts.set(line.itemId, (counts.get(line.itemId) ?? 0) + 1);
  }
  return counts;
}

export async function listOftenBoughtReorderItems(): Promise<Item[]> {
  const [needing, counts] = await Promise.all([
    items.listItemsNeedingReorder(),
    countPurchasesByItem(),
  ]);
  return needing.filter(
    (item) => (counts.get(item.id) ?? 0) >= OFTEN_BOUGHT_MIN_PURCHASES,
  );
}

/** Adds missing run-list rows for often-bought items that need restock. */
export async function syncReorderSuggestionsForStore(storeId: string): Promise<number> {
  const candidates = await listOftenBoughtReorderItems();
  const existing = await shoppingList.listShoppingListForStore(storeId);
  const onList = new Set(existing.map((e) => e.itemId));
  let added = 0;
  for (const item of candidates) {
    if (onList.has(item.id)) continue;
    await shoppingList.addShoppingListEntry({
      storeId,
      itemId: item.id,
      quantity: item.usualQuantity,
    });
    added += 1;
  }
  return added;
}