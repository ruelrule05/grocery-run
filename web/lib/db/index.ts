export {
  DB_NAME,
  DB_VERSION,
  GroceryRunDatabase,
  ensureDefaultSettings,
  getDb,
  isBrowserDbAvailable,
  openDb,
} from "./database";

export type { GroceryRunTables } from "./database";

export {
  DEFAULT_CURRENCY,
  SETTINGS_ROW_ID,
} from "./types";

export type {
  Aisle,
  AisleUpdate,
  AppSettings,
  CurrencyCode,
  Item,
  ItemStoreAisle,
  ItemUpdate,
  NewAisle,
  NewItem,
  NewItemStoreAisle,
  NewPriceRecord,
  NewReceipt,
  NewReceiptLine,
  NewShoppingListEntry,
  NewStore,
  PriceRecord,
  Receipt,
  ReceiptLine,
  SettingsUpdate,
  ShoppingListEntry,
  ShoppingListEntryUpdate,
  Store,
  StoreUpdate,
} from "./types";

export { createId, nowIso, todayDateString } from "./id";

export * as aisles from "./repositories/aisles";
export * as items from "./repositories/items";
export * as prices from "./repositories/prices";
export * as receipts from "./repositories/receipts";
export * as settings from "./repositories/settings";
export * as shoppingList from "./repositories/shopping-list";
export * as stores from "./repositories/stores";
export * as reports from "./repositories/reports";

/** Opens the database and ensures default settings exist. */
export async function initLocalData(): Promise<void> {
  const { openDb, ensureDefaultSettings } = await import("./database");
  const db = await openDb();
  await ensureDefaultSettings(db);
}