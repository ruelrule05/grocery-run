import { createId, nowIso } from "../id";
import { getDb } from "../database";
import type {
  NewShoppingListEntry,
  ShoppingListEntry,
  ShoppingListEntryUpdate,
} from "../types";

export async function listShoppingListForStore(storeId: string): Promise<ShoppingListEntry[]> {
  return getDb().shoppingListEntries.where("storeId").equals(storeId).toArray();
}

export async function getShoppingListEntry(id: string): Promise<ShoppingListEntry | undefined> {
  return getDb().shoppingListEntries.get(id);
}

export async function addShoppingListEntry(
  input: NewShoppingListEntry,
): Promise<ShoppingListEntry> {
  const db = getDb();
  const timestamp = nowIso();
  const existing = await db.shoppingListEntries
    .where("[storeId+itemId]")
    .equals([input.storeId, input.itemId])
    .first();

  if (existing) {
    const updated: ShoppingListEntry = {
      ...existing,
      quantity: input.quantity,
      checked: input.checked ?? existing.checked,
      updatedAt: timestamp,
    };
    await db.shoppingListEntries.put(updated);
    return updated;
  }

  const entry: ShoppingListEntry = {
    id: createId(),
    storeId: input.storeId,
    itemId: input.itemId,
    quantity: input.quantity,
    checked: input.checked ?? false,
    createdAt: timestamp,
    updatedAt: timestamp,
  };
  await db.shoppingListEntries.add(entry);
  return entry;
}

export async function updateShoppingListEntry(
  id: string,
  patch: ShoppingListEntryUpdate,
): Promise<ShoppingListEntry> {
  const db = getDb();
  const existing = await db.shoppingListEntries.get(id);
  if (!existing) {
    throw new Error(`Shopping list entry not found: ${id}`);
  }
  const updated: ShoppingListEntry = {
    ...existing,
    ...patch,
    updatedAt: nowIso(),
  };
  await db.shoppingListEntries.put(updated);
  return updated;
}

export async function removeShoppingListEntry(id: string): Promise<void> {
  await getDb().shoppingListEntries.delete(id);
}

export async function clearCheckedShoppingListEntries(storeId: string): Promise<number> {
  const db = getDb();
  const ids = await db.shoppingListEntries
    .where("storeId")
    .equals(storeId)
    .filter((entry) => entry.checked)
    .primaryKeys();
  await db.shoppingListEntries.bulkDelete(ids);
  return ids.length;
}

export async function clearShoppingListForStore(storeId: string): Promise<number> {
  return getDb().shoppingListEntries.where("storeId").equals(storeId).delete();
}