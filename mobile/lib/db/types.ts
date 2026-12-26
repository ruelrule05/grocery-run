/** ISO 4217 currency code; app default is {@link DEFAULT_CURRENCY}. */
export type CurrencyCode = string;

export const SETTINGS_ROW_ID = "app-settings" as const;
export const DEFAULT_CURRENCY: CurrencyCode = "PHP";

export interface Store {
  id: string;
  name: string;
  /** Lower sorts first in pickers. */
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface Aisle {
  id: string;
  storeId: string;
  label: string;
  /** Walk order within the store (lower first). */
  sortOrder: number;
}

export interface Item {
  id: string;
  name: string;
  /** e.g. kg, L, pcs */
  unit: string;
  usualQuantity: number;
  reorderLevel: number;
  pantryQuantity: number;
  createdAt: string;
  updatedAt: string;
}

/** Maps an item to an aisle for a specific store. */
export interface ItemStoreAisle {
  id: string;
  itemId: string;
  storeId: string;
  aisleId: string;
}

export interface Receipt {
  id: string;
  storeId: string;
  /** Calendar date of purchase (YYYY-MM-DD). */
  purchasedOn: string;
  createdAt: string;
}

export interface ReceiptLine {
  id: string;
  receiptId: string;
  itemId: string | null;
  /** Line text as shown on the receipt or chosen at review. */
  name: string;
  quantity: number;
  /** Total paid for this line (all units). */
  lineTotal: number;
}

export interface PriceRecord {
  id: string;
  itemId: string;
  storeId: string;
  receiptLineId: string | null;
  recordedAt: string;
  unitPrice: number;
  quantity: number;
}

export interface ShoppingListEntry {
  id: string;
  storeId: string;
  itemId: string;
  quantity: number;
  checked: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AppSettings {
  id: typeof SETTINGS_ROW_ID;
  currency: CurrencyCode;
  lastBackupAt: string | null;
  /** Set when first-run setup is finished (scan, manual entry, or skip). */
  onboardingCompletedAt: string | null;
}

export type NewStore = Omit<Store, "id" | "createdAt" | "updatedAt">;
export type StoreUpdate = Partial<Omit<Store, "id" | "createdAt">>;

export type NewAisle = Omit<Aisle, "id">;
export type AisleUpdate = Partial<Omit<Aisle, "id" | "storeId">>;

export type NewItem = Omit<Item, "id" | "createdAt" | "updatedAt">;
export type ItemUpdate = Partial<Omit<Item, "id" | "createdAt">>;

export type NewItemStoreAisle = Omit<ItemStoreAisle, "id">;

export type NewReceipt = Omit<Receipt, "id" | "createdAt">;
export type NewReceiptLine = Omit<ReceiptLine, "id">;

export type NewPriceRecord = Omit<PriceRecord, "id">;

export type NewShoppingListEntry = Omit<
  ShoppingListEntry,
  "id" | "createdAt" | "updatedAt" | "checked"
> & { checked?: boolean };

export type ShoppingListEntryUpdate = Partial<
  Pick<ShoppingListEntry, "quantity" | "checked">
>;

export type SettingsUpdate = Partial<
  Pick<AppSettings, "currency" | "lastBackupAt" | "onboardingCompletedAt">
>;