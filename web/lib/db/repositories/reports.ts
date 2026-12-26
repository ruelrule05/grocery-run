import { getDb } from "../database";
import type { Item, PriceRecord } from "../types";
import { compareUnitPrices, type PriceChangeDirection } from "@/lib/pricing/price-change";

const FAST_MOVING_WINDOW_DAYS = 90;
const DEFAULT_LIMIT = 10;

export type FastMovingRow = {
  itemId: string;
  purchaseCount: number;
  lastRecordedAt: string;
};

export type ExpensiveItemRow = {
  itemId: string;
  storeId: string;
  unitPrice: number;
  recordedAt: string;
};

export type RecentPriceChangeRow = {
  itemId: string;
  storeId: string;
  previousUnitPrice: number;
  currentUnitPrice: number;
  recordedAt: string;
  direction: Exclude<PriceChangeDirection, "unchanged">;
};

function cutoffIso(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return date.toISOString();
}

function groupPriceRecordsByItemStore(
  records: PriceRecord[],
): Map<string, PriceRecord[]> {
  const map = new Map<string, PriceRecord[]>();
  for (const record of records) {
    const key = `${record.itemId}\0${record.storeId}`;
    const bucket = map.get(key);
    if (bucket) {
      bucket.push(record);
    } else {
      map.set(key, [record]);
    }
  }
  for (const bucket of map.values()) {
    bucket.sort((a, b) => b.recordedAt.localeCompare(a.recordedAt));
  }
  return map;
}

/** Items bought most often in the last {@link FAST_MOVING_WINDOW_DAYS} days. */
export async function listFastMovingItems(
  limit = DEFAULT_LIMIT,
): Promise<FastMovingRow[]> {
  const db = getDb();
  const since = cutoffIso(FAST_MOVING_WINDOW_DAYS);
  const records = await db.priceRecords
    .where("recordedAt")
    .aboveOrEqual(since)
    .toArray();

  const counts = new Map<string, { count: number; lastRecordedAt: string }>();
  for (const record of records) {
    const existing = counts.get(record.itemId);
    if (!existing) {
      counts.set(record.itemId, {
        count: 1,
        lastRecordedAt: record.recordedAt,
      });
      continue;
    }
    existing.count += 1;
    if (record.recordedAt > existing.lastRecordedAt) {
      existing.lastRecordedAt = record.recordedAt;
    }
  }

  return [...counts.entries()]
    .map(([itemId, { count, lastRecordedAt }]) => ({
      itemId,
      purchaseCount: count,
      lastRecordedAt,
    }))
    .sort((a, b) => b.purchaseCount - a.purchaseCount || b.lastRecordedAt.localeCompare(a.lastRecordedAt))
    .slice(0, limit);
}

/** Latest recorded unit price per item (highest recent price wins ties on one store). */
export async function listMostExpensiveItems(
  limit = DEFAULT_LIMIT,
): Promise<ExpensiveItemRow[]> {
  const db = getDb();
  const all = await db.priceRecords.orderBy("recordedAt").reverse().toArray();
  const latestByItem = new Map<string, ExpensiveItemRow>();

  for (const record of all) {
    if (latestByItem.has(record.itemId)) {
      continue;
    }
    latestByItem.set(record.itemId, {
      itemId: record.itemId,
      storeId: record.storeId,
      unitPrice: record.unitPrice,
      recordedAt: record.recordedAt,
    });
  }

  return [...latestByItem.values()]
    .sort((a, b) => b.unitPrice - a.unitPrice || b.recordedAt.localeCompare(a.recordedAt))
    .slice(0, limit);
}

/** Most recent unit-price moves per item and store (newest change first). */
export async function listRecentPriceChanges(
  limit = DEFAULT_LIMIT,
): Promise<RecentPriceChangeRow[]> {
  const db = getDb();
  const all = await db.priceRecords.toArray();
  const grouped = groupPriceRecordsByItemStore(all);
  const changes: RecentPriceChangeRow[] = [];

  for (const bucket of grouped.values()) {
    if (bucket.length < 2) {
      continue;
    }
    const current = bucket[0];
    const previous = bucket[1];
    const direction = compareUnitPrices(previous.unitPrice, current.unitPrice);
    if (direction === "unchanged") {
      continue;
    }
    changes.push({
      itemId: current.itemId,
      storeId: current.storeId,
      previousUnitPrice: previous.unitPrice,
      currentUnitPrice: current.unitPrice,
      recordedAt: current.recordedAt,
      direction,
    });
  }

  return changes
    .sort((a, b) => b.recordedAt.localeCompare(a.recordedAt))
    .slice(0, limit);
}

export type ItemPriceHistoryPoint = {
  record: PriceRecord;
  direction: PriceChangeDirection;
  previousUnitPrice: number | null;
};

/** Newest-first price history with direction vs the prior purchase at the same store. */
export async function buildPriceHistoryWithChanges(
  itemId: string,
  storeId?: string,
): Promise<ItemPriceHistoryPoint[]> {
  const db = getDb();
  let records = await db.priceRecords.where("itemId").equals(itemId).toArray();
  if (storeId) {
    records = records.filter((r) => r.storeId === storeId);
  }
  records.sort((a, b) => b.recordedAt.localeCompare(a.recordedAt));

  return records.map((record, index) => {
    const olderSameStore = records
      .slice(index + 1)
      .find((r) => r.storeId === record.storeId);
    const previousUnitPrice = olderSameStore?.unitPrice ?? null;
    const direction =
      previousUnitPrice === null
        ? "unchanged"
        : compareUnitPrices(previousUnitPrice, record.unitPrice);
    return { record, direction, previousUnitPrice };
  });
}

export async function buildItemNameMap(items: Item[]): Promise<Map<string, string>> {
  return new Map(items.map((item) => [item.id, item.name]));
}

export async function buildStoreNameMap(): Promise<Map<string, string>> {
  const db = getDb();
  const stores = await db.stores.toArray();
  return new Map(stores.map((store) => [store.id, store.name]));
}