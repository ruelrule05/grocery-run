import { createId, nowIso } from "../id";
import { getDb } from "../database";
import type {
  Item,
  ItemStoreAisle,
  ItemUpdate,
  NewItem,
  NewItemStoreAisle,
} from "../types";

export async function listItems(): Promise<Item[]> {
  const db = getDb();
  return db.items.orderBy("name").toArray();
}

export async function getItem(id: string): Promise<Item | undefined> {
  return getDb().items.get(id);
}

export async function searchItemsByName(query: string): Promise<Item[]> {
  const normalized = query.trim().toLowerCase();
  if (!normalized) {
    return listItems();
  }
  const all = await listItems();
  return all.filter((item) => item.name.toLowerCase().includes(normalized));
}

export async function listItemsNeedingReorder(): Promise<Item[]> {
  const all = await listItems();
  return all.filter((item) => item.pantryQuantity <= item.reorderLevel);
}

export async function createItem(input: NewItem): Promise<Item> {
  const db = getDb();
  const timestamp = nowIso();
  const item: Item = {
    id: createId(),
    createdAt: timestamp,
    updatedAt: timestamp,
    ...input,
  };
  await db.items.add(item);
  return item;
}

export async function updateItem(id: string, patch: ItemUpdate): Promise<Item> {
  const db = getDb();
  const existing = await db.items.get(id);
  if (!existing) {
    throw new Error(`Item not found: ${id}`);
  }
  const updated: Item = {
    ...existing,
    ...patch,
    updatedAt: nowIso(),
  };
  await db.items.put(updated);
  return updated;
}

export async function deleteItem(id: string): Promise<void> {
  const db = getDb();
  await db.transaction(
    "rw",
    [db.items, db.itemStoreAisles, db.receiptLines, db.priceRecords, db.shoppingListEntries],
    async () => {
      await db.itemStoreAisles.where("itemId").equals(id).delete();
      await db.receiptLines.where("itemId").equals(id).modify({ itemId: null });
      await db.priceRecords.where("itemId").equals(id).delete();
      await db.shoppingListEntries.where("itemId").equals(id).delete();
      await db.items.delete(id);
    },
  );
}

export async function getItemAisleForStore(
  itemId: string,
  storeId: string,
): Promise<ItemStoreAisle | undefined> {
  const db = getDb();
  return db.itemStoreAisles.where("[storeId+itemId]").equals([storeId, itemId]).first();
}

export async function listItemAislesForStore(storeId: string): Promise<ItemStoreAisle[]> {
  return getDb().itemStoreAisles.where("storeId").equals(storeId).toArray();
}

export async function setItemAisleForStore(
  input: NewItemStoreAisle,
): Promise<ItemStoreAisle> {
  const db = getDb();
  const existing = await getItemAisleForStore(input.itemId, input.storeId);
  if (existing) {
    const updated: ItemStoreAisle = { ...existing, aisleId: input.aisleId };
    await db.itemStoreAisles.put(updated);
    return updated;
  }
  const placement: ItemStoreAisle = { id: createId(), ...input };
  await db.itemStoreAisles.add(placement);
  return placement;
}

export async function clearItemAisleForStore(itemId: string, storeId: string): Promise<void> {
  const db = getDb();
  await db.itemStoreAisles.where("[storeId+itemId]").equals([storeId, itemId]).delete();
}