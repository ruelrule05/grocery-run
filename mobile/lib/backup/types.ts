import type {
  Aisle,
  AppSettings,
  Item,
  ItemStoreAisle,
  PriceRecord,
  Receipt,
  ReceiptLine,
  ShoppingListEntry,
  Store,
} from "@/lib/db/types";

export const BACKUP_FORMAT = "grocery-run-backup" as const;
export const BACKUP_FORMAT_VERSION = 1;

export interface GroceryRunBackupTables {
  stores: Store[];
  aisles: Aisle[];
  items: Item[];
  itemStoreAisles: ItemStoreAisle[];
  receipts: Receipt[];
  receiptLines: ReceiptLine[];
  priceRecords: PriceRecord[];
  shoppingListEntries: ShoppingListEntry[];
  settings: AppSettings[];
}

export interface GroceryRunBackup {
  format: typeof BACKUP_FORMAT;
  version: number;
  dbVersion: number;
  exportedAt: string;
  tables: GroceryRunBackupTables;
}

export type CloudProviderId = "google" | "onedrive";

export const BACKUP_DRIVE_FILENAME = "grocery-run-backup.json";