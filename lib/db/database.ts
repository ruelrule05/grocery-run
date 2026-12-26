import Dexie, { type EntityTable } from "dexie";
import {
  DEFAULT_CURRENCY,
  SETTINGS_ROW_ID,
  type Aisle,
  type AppSettings,
  type Item,
  type ItemStoreAisle,
  type PriceRecord,
  type Receipt,
  type ReceiptLine,
  type ShoppingListEntry,
  type Store,
} from "./types";

export const DB_NAME = "grocery-run";
export const DB_VERSION = 1;

export type GroceryRunTables = {
  stores: EntityTable<Store, "id">;
  aisles: EntityTable<Aisle, "id">;
  items: EntityTable<Item, "id">;
  itemStoreAisles: EntityTable<ItemStoreAisle, "id">;
  receipts: EntityTable<Receipt, "id">;
  receiptLines: EntityTable<ReceiptLine, "id">;
  priceRecords: EntityTable<PriceRecord, "id">;
  shoppingListEntries: EntityTable<ShoppingListEntry, "id">;
  settings: EntityTable<AppSettings, "id">;
};

export class GroceryRunDatabase extends Dexie {
  stores!: GroceryRunTables["stores"];
  aisles!: GroceryRunTables["aisles"];
  items!: GroceryRunTables["items"];
  itemStoreAisles!: GroceryRunTables["itemStoreAisles"];
  receipts!: GroceryRunTables["receipts"];
  receiptLines!: GroceryRunTables["receiptLines"];
  priceRecords!: GroceryRunTables["priceRecords"];
  shoppingListEntries!: GroceryRunTables["shoppingListEntries"];
  settings!: GroceryRunTables["settings"];

  constructor() {
    super(DB_NAME);

    this.version(DB_VERSION).stores({
      stores: "id, name, sortOrder",
      aisles: "id, storeId, [storeId+sortOrder]",
      items: "id, name, updatedAt",
      itemStoreAisles: "id, itemId, storeId, [storeId+itemId], aisleId",
      receipts: "id, storeId, purchasedOn, [storeId+purchasedOn]",
      receiptLines: "id, receiptId, itemId",
      priceRecords: "id, itemId, storeId, recordedAt, [itemId+recordedAt]",
      shoppingListEntries: "id, storeId, itemId, [storeId+itemId], checked",
      settings: "id",
    });
  }
}

let dbInstance: GroceryRunDatabase | undefined;

export function isBrowserDbAvailable(): boolean {
  return typeof indexedDB !== "undefined";
}

export function getDb(): GroceryRunDatabase {
  if (!isBrowserDbAvailable()) {
    throw new Error("IndexedDB is only available in the browser.");
  }
  if (!dbInstance) {
    dbInstance = new GroceryRunDatabase();
  }
  return dbInstance;
}

export async function openDb(): Promise<GroceryRunDatabase> {
  const db = getDb();
  await db.open();
  return db;
}

const defaultSettings = (): AppSettings => ({
  id: SETTINGS_ROW_ID,
  currency: DEFAULT_CURRENCY,
  lastBackupAt: null,
  onboardingCompletedAt: null,
});

export async function ensureDefaultSettings(db: GroceryRunDatabase): Promise<AppSettings> {
  const existing = await db.settings.get(SETTINGS_ROW_ID);
  if (existing) {
    return {
      ...defaultSettings(),
      ...existing,
      onboardingCompletedAt: existing.onboardingCompletedAt ?? null,
    };
  }
  const defaults = defaultSettings();
  await db.settings.put(defaults);
  return defaults;
}