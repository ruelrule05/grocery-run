import { createId } from "../id";
import { getDb } from "../database";
import type { Aisle, AisleUpdate, NewAisle } from "../types";

export async function listAislesForStore(storeId: string): Promise<Aisle[]> {
  const db = getDb();
  return db.aisles.where("storeId").equals(storeId).sortBy("sortOrder");
}

export async function getAisle(id: string): Promise<Aisle | undefined> {
  return getDb().aisles.get(id);
}

export async function createAisle(input: NewAisle): Promise<Aisle> {
  const db = getDb();
  const aisle: Aisle = { id: createId(), ...input };
  await db.aisles.add(aisle);
  return aisle;
}

export async function updateAisle(id: string, patch: AisleUpdate): Promise<Aisle> {
  const db = getDb();
  const existing = await db.aisles.get(id);
  if (!existing) {
    throw new Error(`Aisle not found: ${id}`);
  }
  const updated: Aisle = { ...existing, ...patch };
  await db.aisles.put(updated);
  return updated;
}

export async function deleteAisle(id: string): Promise<void> {
  const db = getDb();
  await db.transaction("rw", db.aisles, db.itemStoreAisles, async () => {
    await db.itemStoreAisles.where("aisleId").equals(id).delete();
    await db.aisles.delete(id);
  });
}