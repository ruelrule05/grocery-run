import * as SQLite from "expo-sqlite";
import {
  DEFAULT_CURRENCY,
  SETTINGS_ROW_ID,
  type AppSettings,
  type Aisle,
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

const SCHEMA = `
PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS stores (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  sortOrder INTEGER NOT NULL,
  createdAt TEXT NOT NULL,
  updatedAt TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS aisles (
  id TEXT PRIMARY KEY NOT NULL,
  storeId TEXT NOT NULL,
  label TEXT NOT NULL,
  sortOrder INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS items (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  unit TEXT NOT NULL,
  usualQuantity REAL NOT NULL,
  reorderLevel REAL NOT NULL,
  pantryQuantity REAL NOT NULL,
  createdAt TEXT NOT NULL,
  updatedAt TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS item_store_aisles (
  id TEXT PRIMARY KEY NOT NULL,
  itemId TEXT NOT NULL,
  storeId TEXT NOT NULL,
  aisleId TEXT NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_item_store ON item_store_aisles (storeId, itemId);
CREATE TABLE IF NOT EXISTS receipts (
  id TEXT PRIMARY KEY NOT NULL,
  storeId TEXT NOT NULL,
  purchasedOn TEXT NOT NULL,
  createdAt TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS receipt_lines (
  id TEXT PRIMARY KEY NOT NULL,
  receiptId TEXT NOT NULL,
  itemId TEXT,
  name TEXT NOT NULL,
  quantity REAL NOT NULL,
  lineTotal REAL NOT NULL
);
CREATE TABLE IF NOT EXISTS price_records (
  id TEXT PRIMARY KEY NOT NULL,
  itemId TEXT NOT NULL,
  storeId TEXT NOT NULL,
  receiptLineId TEXT,
  recordedAt TEXT NOT NULL,
  unitPrice REAL NOT NULL,
  quantity REAL NOT NULL
);
CREATE TABLE IF NOT EXISTS shopping_list_entries (
  id TEXT PRIMARY KEY NOT NULL,
  storeId TEXT NOT NULL,
  itemId TEXT NOT NULL,
  quantity REAL NOT NULL,
  checked INTEGER NOT NULL,
  createdAt TEXT NOT NULL,
  updatedAt TEXT NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_shopping_store_item ON shopping_list_entries (storeId, itemId);
CREATE TABLE IF NOT EXISTS settings (
  id TEXT PRIMARY KEY NOT NULL,
  currency TEXT NOT NULL,
  lastBackupAt TEXT,
  onboardingCompletedAt TEXT
);
`;

type Row = Record<string, unknown>;

function parseShopping(row: Row): ShoppingListEntry {
  return {
    ...row,
    checked: Boolean(row.checked),
  } as ShoppingListEntry;
}

function parseSettings(row: Row): AppSettings {
  return {
    id: SETTINGS_ROW_ID,
    currency: String(row.currency),
    lastBackupAt: row.lastBackupAt ? String(row.lastBackupAt) : null,
    onboardingCompletedAt: row.onboardingCompletedAt
      ? String(row.onboardingCompletedAt)
      : null,
  };
}

type TableName =
  | "stores"
  | "aisles"
  | "items"
  | "item_store_aisles"
  | "receipts"
  | "receipt_lines"
  | "price_records"
  | "shopping_list_entries"
  | "settings";

class Table<T extends { id: string }> {
  constructor(
    private db: SQLite.SQLiteDatabase,
    private name: TableName,
    private parse: (row: Row) => T = (r) => r as T,
    private serialize?: (row: T) => Row,
  ) {}

  async get(id: string): Promise<T | undefined> {
    const row = await this.db.getFirstAsync<Row>(
      `SELECT * FROM ${this.name} WHERE id = ?`,
      id,
    );
    return row ? this.parse(row) : undefined;
  }

  async add(row: T): Promise<void> {
    const data = this.serialize ? this.serialize(row) : (row as unknown as Row);
    const keys = Object.keys(data);
    const placeholders = keys.map(() => "?").join(", ");
    await this.db.runAsync(
      `INSERT INTO ${this.name} (${keys.join(", ")}) VALUES (${placeholders})`,
      ...(keys.map((k) => data[k] as SQLite.SQLiteBindValue)),
    );
  }

  async put(row: T): Promise<void> {
    const data = this.serialize ? this.serialize(row) : (row as unknown as Row);
    const keys = Object.keys(data);
    const updates = keys.map((k) => `${k} = excluded.${k}`).join(", ");
    await this.db.runAsync(
      `INSERT INTO ${this.name} (${keys.join(", ")}) VALUES (${keys.map(() => "?").join(", ")})
       ON CONFLICT(id) DO UPDATE SET ${updates}`,
      ...(keys.map((k) => data[k] as SQLite.SQLiteBindValue)),
    );
  }

  async delete(id: string): Promise<void> {
    await this.db.runAsync(`DELETE FROM ${this.name} WHERE id = ?`, id);
  }

  async bulkDelete(ids: string[]): Promise<void> {
    if (ids.length === 0) return;
    const placeholders = ids.map(() => "?").join(", ");
    await this.db.runAsync(
      `DELETE FROM ${this.name} WHERE id IN (${placeholders})`,
      ...ids,
    );
  }

  async bulkAdd(rows: T[]): Promise<void> {
    for (const row of rows) {
      await this.add(row);
    }
  }

  async bulkPut(rows: T[]): Promise<void> {
    for (const row of rows) {
      await this.put(row);
    }
  }

  async clear(): Promise<void> {
    await this.db.runAsync(`DELETE FROM ${this.name}`);
  }

  async toArray(orderBy?: string): Promise<T[]> {
    const sql = orderBy
      ? `SELECT * FROM ${this.name} ORDER BY ${orderBy}`
      : `SELECT * FROM ${this.name}`;
    const rows = await this.db.getAllAsync<Row>(sql);
    return rows.map((r) => this.parse(r));
  }

  filter(predicate: (row: T) => boolean) {
    const self = this;
    return {
      async toArray(): Promise<T[]> {
        return (await self.toArray()).filter(predicate);
      },
    };
  }

  where(field: string) {
    const self = this;
    const col = field;
    return {
      aboveOrEqual(threshold: string) {
        return {
          async toArray(): Promise<T[]> {
            const rows = await self.db.getAllAsync<Row>(
              `SELECT * FROM ${self.name} WHERE ${col} >= ?`,
              threshold,
            );
            return rows.map((r) => self.parse(r));
          },
        };
      },
      anyOf(values: string[]) {
        return {
          async delete(): Promise<void> {
            if (values.length === 0) return;
            const placeholders = values.map(() => "?").join(", ");
            await self.db.runAsync(
              `DELETE FROM ${self.name} WHERE ${col} IN (${placeholders})`,
              ...values,
            );
          },
        };
      },
      equals(value: string | number | boolean | [string, string]) {
        if (Array.isArray(value) && field === "[storeId+itemId]") {
          const storeId = value[0];
          const itemId = value[1];
          return {
            async first(): Promise<T | undefined> {
              const row = await self.db.getFirstAsync<Row>(
                `SELECT * FROM ${self.name} WHERE storeId = ? AND itemId = ?`,
                storeId,
                itemId,
              );
              return row ? self.parse(row) : undefined;
            },
            async sortBy(): Promise<T[]> {
              const row = await this.first();
              return row ? [row] : [];
            },
            async toArray(): Promise<T[]> {
              return this.sortBy();
            },
            reverse() {
              return this;
            },
            async delete(): Promise<number> {
              const result = await self.db.runAsync(
                `DELETE FROM ${self.name} WHERE storeId = ? AND itemId = ?`,
                storeId,
                itemId,
              );
              return result.changes ?? 0;
            },
            filter() {
              return { toArray: () => this.toArray(), primaryKeys: async () => [] };
            },
            async modify(patch: Partial<T>): Promise<void> {
              const row = await this.first();
              if (row) await self.put({ ...row, ...patch });
            },
            anyOf: undefined,
            aboveOrEqual: undefined,
          };
        }
        return {
          async sortBy(sortField: string): Promise<T[]> {
            const rows = await self.db.getAllAsync<Row>(
              `SELECT * FROM ${self.name} WHERE ${col} = ? ORDER BY ${sortField} ASC`,
              value as string | number,
            );
            return rows.map((r) => self.parse(r));
          },
          reverse() {
            return {
              async sortBy(sortField: string): Promise<T[]> {
                const rows = await self.db.getAllAsync<Row>(
                  `SELECT * FROM ${self.name} WHERE ${col} = ? ORDER BY ${sortField} DESC`,
                  value as string | number,
                );
                return rows.map((r) => self.parse(r));
              },
              async toArray(): Promise<T[]> {
                const rows = await self.db.getAllAsync<Row>(
                  `SELECT * FROM ${self.name} WHERE ${col} = ? ORDER BY ${col} DESC`,
                  value as string | number,
                );
                return rows.map((r) => self.parse(r));
              },
            };
          },
          async toArray(): Promise<T[]> {
            const rows = await self.db.getAllAsync<Row>(
              `SELECT * FROM ${self.name} WHERE ${col} = ?`,
              value as string | number,
            );
            return rows.map((r) => self.parse(r));
          },
          async first(): Promise<T | undefined> {
            const row = await self.db.getFirstAsync<Row>(
              `SELECT * FROM ${self.name} WHERE ${col} = ? LIMIT 1`,
              value as string | number,
            );
            return row ? self.parse(row) : undefined;
          },
          async delete(): Promise<number> {
            const result = await self.db.runAsync(
              `DELETE FROM ${self.name} WHERE ${col} = ?`,
              value as string | number,
            );
            return result.changes ?? 0;
          },
          async modify(patch: Partial<T>): Promise<void> {
            const rows = await this.toArray();
            for (const row of rows) {
              await self.put({ ...row, ...patch });
            }
          },
          async primaryKeys(): Promise<string[]> {
            const rows = await self.db.getAllAsync<{ id: string }>(
              `SELECT id FROM ${self.name} WHERE ${col} = ?`,
              value as string | number,
            );
            return rows.map((r) => r.id);
          },
          filter(predicate: (row: T) => boolean) {
            const parent = this;
            return {
              async toArray(): Promise<T[]> {
                const all = await parent.toArray();
                return all.filter(predicate);
              },
              async primaryKeys(): Promise<string[]> {
                const all = await parent.toArray();
                return all.filter(predicate).map((r) => r.id);
              },
            };
          },
          aboveOrEqual(threshold: string) {
            return {
              async toArray(): Promise<T[]> {
                const rows = await self.db.getAllAsync<Row>(
                  `SELECT * FROM ${self.name} WHERE ${col} >= ?`,
                  threshold,
                );
                return rows.map((r) => self.parse(r));
              },
            };
          },
          anyOf(values: string[]) {
            return {
              async delete(): Promise<void> {
                if (values.length === 0) return;
                const placeholders = values.map(() => "?").join(", ");
                await self.db.runAsync(
                  `DELETE FROM ${self.name} WHERE ${col} IN (${placeholders})`,
                  ...values,
                );
              },
            };
          },
        };
      },
      filter(predicate: (row: T) => boolean) {
        return {
          async toArray(): Promise<T[]> {
            const all = await self.toArray();
            return all.filter(predicate);
          },
        };
      },
    };
  }

  orderBy(field: string) {
    const self = this;
    return {
      reverse() {
        return {
          async sortBy(sortField: string): Promise<T[]> {
            const rows = await self.db.getAllAsync<Row>(
              `SELECT * FROM ${self.name} ORDER BY ${sortField} DESC`,
            );
            return rows.map((r) => self.parse(r));
          },
          async toArray(): Promise<T[]> {
            const rows = await self.db.getAllAsync<Row>(
              `SELECT * FROM ${self.name} ORDER BY ${field} DESC`,
            );
            return rows.map((r) => self.parse(r));
          },
        };
      },
      async toArray(): Promise<T[]> {
        const rows = await self.db.getAllAsync<Row>(
          `SELECT * FROM ${self.name} ORDER BY ${field} ASC`,
        );
        return rows.map((r) => self.parse(r));
      },
    };
  }
}

export type GroceryRunTables = {
  stores: Table<Store>;
  aisles: Table<Aisle>;
  items: Table<Item>;
  itemStoreAisles: Table<ItemStoreAisle>;
  receipts: Table<Receipt>;
  receiptLines: Table<ReceiptLine>;
  priceRecords: Table<PriceRecord>;
  shoppingListEntries: Table<ShoppingListEntry>;
  settings: Table<AppSettings>;
};

export class GroceryRunDatabase {
  stores: Table<Store>;
  aisles: Table<Aisle>;
  items: Table<Item>;
  itemStoreAisles: Table<ItemStoreAisle>;
  receipts: Table<Receipt>;
  receiptLines: Table<ReceiptLine>;
  priceRecords: Table<PriceRecord>;
  shoppingListEntries: Table<ShoppingListEntry>;
  settings: Table<AppSettings>;

  constructor(private db: SQLite.SQLiteDatabase) {
    this.stores = new Table(db, "stores");
    this.aisles = new Table(db, "aisles");
    this.items = new Table(db, "items");
    this.itemStoreAisles = new Table(db, "item_store_aisles");
    this.receipts = new Table(db, "receipts");
    this.receiptLines = new Table(db, "receipt_lines");
    this.priceRecords = new Table(db, "price_records");
    this.shoppingListEntries = new Table(db, "shopping_list_entries", parseShopping, (row) => ({
      ...row,
      checked: row.checked ? 1 : 0,
    }));
    this.settings = new Table(db, "settings", parseSettings, (row) => ({
      id: row.id,
      currency: row.currency,
      lastBackupAt: row.lastBackupAt,
      onboardingCompletedAt: row.onboardingCompletedAt,
    }));
  }

  async open(): Promise<void> {
    await this.db.execAsync(SCHEMA);
  }

  async transaction<T>(_mode: string, ...args: unknown[]): Promise<T> {
    const fn = args[args.length - 1];
    if (typeof fn !== "function") {
      throw new Error("transaction requires a callback");
    }
    await this.db.execAsync("BEGIN IMMEDIATE");
    try {
      const result = await (fn as () => Promise<T>)();
      await this.db.execAsync("COMMIT");
      return result;
    } catch (error) {
      await this.db.execAsync("ROLLBACK");
      throw error;
    }
  }
}

let dbInstance: GroceryRunDatabase | undefined;
let sqliteDb: SQLite.SQLiteDatabase | undefined;

export function isBrowserDbAvailable(): boolean {
  return true;
}

export function getDb(): GroceryRunDatabase {
  if (!dbInstance) {
    throw new Error("Database not open. Call openDb() first.");
  }
  return dbInstance;
}

export async function openDb(): Promise<GroceryRunDatabase> {
  if (!sqliteDb) {
    sqliteDb = await SQLite.openDatabaseAsync(DB_NAME);
  }
  if (!dbInstance) {
    dbInstance = new GroceryRunDatabase(sqliteDb);
    await dbInstance.open();
  }
  return dbInstance;
}

const defaultSettings = (): AppSettings => ({
  id: SETTINGS_ROW_ID,
  currency: DEFAULT_CURRENCY,
  lastBackupAt: null,
  onboardingCompletedAt: null,
});

export async function ensureDefaultSettings(
  db: GroceryRunDatabase = getDb(),
): Promise<AppSettings> {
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