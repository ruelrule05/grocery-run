import { createId, nowIso } from "../id";
import { getDb } from "../database";
import type { NewStore, Store, StoreUpdate } from "../types";

export async function listStores(): Promise<Store[]> {
  const db = getDb();
  return db.stores.orderBy("sortOrder").toArray();
}

export async function getStore(id: string): Promise<Store | undefined> {
  return getDb().stores.get(id);
}

export async function createStore(input: NewStore): Promise<Store> {
  const db = getDb();
  const timestamp = nowIso();
  const store: Store = {
    id: createId(),
    createdAt: timestamp,
    updatedAt: timestamp,
    ...input,
  };
  await db.stores.add(store);
  return store;
}

export async function updateStore(id: string, patch: StoreUpdate): Promise<Store> {
  const db = getDb();
  const existing = await db.stores.get(id);
  if (!existing) {
    throw new Error(`Store not found: ${id}`);
  }
  const updated: Store = {
    ...existing,
    ...patch,
    updatedAt: nowIso(),
  };
  await db.stores.put(updated);
  return updated;
}

export async function deleteStore(id: string): Promise<void> {
  const db = getDb();
  await db.transaction(
    "rw",
    [
      db.stores,
      db.aisles,
      db.itemStoreAisles,
      db.receipts,
      db.receiptLines,
      db.priceRecords,
      db.shoppingListEntries,
    ],
    async () => {
      const receipts = await db.receipts.where("storeId").equals(id).toArray();
      const receiptIds = receipts.map((r) => r.id);
      if (receiptIds.length > 0) {
        await db.receiptLines.where("receiptId").anyOf(receiptIds).delete();
        await db.receipts.bulkDelete(receiptIds);
      }
      await db.priceRecords.where("storeId").equals(id).delete();
      await db.shoppingListEntries.where("storeId").equals(id).delete();
      await db.itemStoreAisles.where("storeId").equals(id).delete();
      await db.aisles.where("storeId").equals(id).delete();
      await db.stores.delete(id);
    },
  );
}