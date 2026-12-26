import { createId } from "../id";
import { getDb, type GroceryRunDatabase } from "../database";
import type { NewPriceRecord, PriceRecord } from "../types";

export async function addPriceRecord(
  input: NewPriceRecord,
  db: GroceryRunDatabase = getDb(),
): Promise<PriceRecord> {
  const record: PriceRecord = { id: createId(), ...input };
  await db.priceRecords.add(record);
  return record;
}

export async function listPriceHistoryForItem(
  itemId: string,
  storeId?: string,
): Promise<PriceRecord[]> {
  const db = getDb();
  const records = await db.priceRecords.where("itemId").equals(itemId).reverse().sortBy("recordedAt");
  if (!storeId) {
    return records;
  }
  return records.filter((r) => r.storeId === storeId);
}

export async function getLatestPriceForItem(
  itemId: string,
  storeId?: string,
): Promise<PriceRecord | undefined> {
  const history = await listPriceHistoryForItem(itemId, storeId);
  return history[0];
}

export async function listPriceRecordsForStore(storeId: string): Promise<PriceRecord[]> {
  return getDb().priceRecords.where("storeId").equals(storeId).reverse().sortBy("recordedAt");
}