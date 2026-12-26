import * as DocumentPicker from "expo-document-picker";
import * as FileSystem from "expo-file-system/legacy";
import * as Sharing from "expo-sharing";
import { DB_VERSION, ensureDefaultSettings, openDb } from "@/lib/db/database";
import type { GroceryRunBackup, GroceryRunBackupTables } from "./types";
import { BACKUP_FORMAT, BACKUP_FORMAT_VERSION } from "./types";
import { updateSettings } from "@/lib/db/repositories/settings";

const TABLE_NAMES = [
  "stores",
  "aisles",
  "items",
  "itemStoreAisles",
  "receipts",
  "receiptLines",
  "priceRecords",
  "shoppingListEntries",
  "settings",
] as const satisfies readonly (keyof GroceryRunBackupTables)[];

export async function collectBackupTables(): Promise<GroceryRunBackupTables> {
  const db = await openDb();
  await ensureDefaultSettings(db);

  return {
    stores: await db.stores.toArray(),
    aisles: await db.aisles.toArray(),
    items: await db.items.toArray(),
    itemStoreAisles: await db.itemStoreAisles.toArray(),
    receipts: await db.receipts.toArray(),
    receiptLines: await db.receiptLines.toArray(),
    priceRecords: await db.priceRecords.toArray(),
    shoppingListEntries: await db.shoppingListEntries.toArray(),
    settings: await db.settings.toArray(),
  };
}

export async function createBackup(): Promise<GroceryRunBackup> {
  const tables = await collectBackupTables();
  return {
    format: BACKUP_FORMAT,
    version: BACKUP_FORMAT_VERSION,
    dbVersion: DB_VERSION,
    exportedAt: new Date().toISOString(),
    tables,
  };
}

export function backupToJson(backup: GroceryRunBackup, pretty = true): string {
  return JSON.stringify(backup, null, pretty ? 2 : 0);
}

export function parseBackupJson(text: string): GroceryRunBackup {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error("The file is not valid JSON.");
  }
  return validateBackup(parsed);
}

function validateBackup(value: unknown): GroceryRunBackup {
  if (!value || typeof value !== "object") {
    throw new Error("Backup file is missing a data object.");
  }
  const record = value as Record<string, unknown>;
  if (record.format !== BACKUP_FORMAT) {
    throw new Error(
      "This file is not a Grocery Run backup. Choose a file you exported from Settings."
    );
  }
  if (typeof record.version !== "number" || record.version > BACKUP_FORMAT_VERSION) {
    throw new Error("This backup was made with a newer app version. Update Grocery Run and try again.");
  }
  if (!record.tables || typeof record.tables !== "object") {
    throw new Error("Backup file is missing grocery data.");
  }
  const tables = record.tables as Record<string, unknown>;
  for (const name of TABLE_NAMES) {
    if (!Array.isArray(tables[name])) {
      throw new Error(`Backup file is incomplete (missing ${name}).`);
    }
  }
  return {
    format: BACKUP_FORMAT,
    version: record.version as number,
    dbVersion: typeof record.dbVersion === "number" ? record.dbVersion : 1,
    exportedAt:
      typeof record.exportedAt === "string"
        ? record.exportedAt
        : new Date().toISOString(),
    tables: record.tables as GroceryRunBackupTables,
  };
}

export async function restoreBackup(backup: GroceryRunBackup): Promise<void> {
  validateBackup(backup);
  const db = await openDb();

  await db.transaction(
    "rw",
    [
      db.stores,
      db.aisles,
      db.items,
      db.itemStoreAisles,
      db.receipts,
      db.receiptLines,
      db.priceRecords,
      db.shoppingListEntries,
      db.settings,
    ],
    async () => {
      await db.stores.clear();
      await db.aisles.clear();
      await db.items.clear();
      await db.itemStoreAisles.clear();
      await db.receipts.clear();
      await db.receiptLines.clear();
      await db.priceRecords.clear();
      await db.shoppingListEntries.clear();
      await db.settings.clear();

      await db.stores.bulkPut(backup.tables.stores);
      await db.aisles.bulkPut(backup.tables.aisles);
      await db.items.bulkPut(backup.tables.items);
      await db.itemStoreAisles.bulkPut(backup.tables.itemStoreAisles);
      await db.receipts.bulkPut(backup.tables.receipts);
      await db.receiptLines.bulkPut(backup.tables.receiptLines);
      await db.priceRecords.bulkPut(backup.tables.priceRecords);
      await db.shoppingListEntries.bulkPut(backup.tables.shoppingListEntries);
      await db.settings.bulkPut(backup.tables.settings);
    }
  );

  await ensureDefaultSettings(db);
}

export function suggestedBackupFilename(exportedAt: string): string {
  const day = exportedAt.slice(0, 10);
  return `grocery-run-backup-${day}.json`;
}

export async function downloadBackupFile(backup: GroceryRunBackup): Promise<void> {
  const json = backupToJson(backup);
  const filename = suggestedBackupFilename(backup.exportedAt);
  const path = `${FileSystem.cacheDirectory}${filename}`;
  await FileSystem.writeAsStringAsync(path, json, {
    encoding: FileSystem.EncodingType.UTF8,
  });
  const canShare = await Sharing.isAvailableAsync();
  if (!canShare) {
    throw new Error("Sharing is not available on this device.");
  }
  await Sharing.shareAsync(path, {
    mimeType: "application/json",
    dialogTitle: "Save Grocery Run backup",
  });
}

export async function pickAndRestoreBackup(): Promise<void> {
  const result = await DocumentPicker.getDocumentAsync({
    type: "application/json",
    copyToCacheDirectory: true,
  });
  if (result.canceled || !result.assets?.[0]?.uri) {
    return;
  }
  const text = await FileSystem.readAsStringAsync(result.assets[0].uri);
  const backup = parseBackupJson(text);
  await restoreBackup(backup);
}

export async function recordSuccessfulBackup(exportedAt: string): Promise<void> {
  await updateSettings({ lastBackupAt: exportedAt });
}