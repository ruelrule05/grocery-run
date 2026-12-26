import type { Aisle, Item, ShoppingListEntry } from "@/lib/db/types";

export const UNMAPPED_AISLE_ID = "__unmapped__";
export const UNMAPPED_AISLE_LABEL = "No aisle yet";

export type RunListRow = {
  entry: ShoppingListEntry;
  item: Item;
  aisleId: string;
};

export type AisleRunGroup = {
  aisleId: string;
  label: string;
  sortOrder: number;
  rows: RunListRow[];
};

export function groupRunListByAisle(
  rows: RunListRow[],
  aisles: Aisle[],
): AisleRunGroup[] {
  const aisleById = new Map(aisles.map((a) => [a.id, a]));
  const groups = new Map<string, RunListRow[]>();

  for (const row of rows) {
    const key = row.aisleId;
    const list = groups.get(key) ?? [];
    list.push(row);
    groups.set(key, list);
  }

  const result: AisleRunGroup[] = [];
  for (const [aisleId, groupRows] of groups) {
    const aisle = aisleById.get(aisleId);
    if (aisleId === UNMAPPED_AISLE_ID || !aisle) {
      result.push({
        aisleId: UNMAPPED_AISLE_ID,
        label: UNMAPPED_AISLE_LABEL,
        sortOrder: Number.MAX_SAFE_INTEGER,
        rows: groupRows.sort((a, b) => a.item.name.localeCompare(b.item.name)),
      });
    } else {
      result.push({
        aisleId,
        label: aisle.label,
        sortOrder: aisle.sortOrder,
        rows: groupRows.sort((a, b) => a.item.name.localeCompare(b.item.name)),
      });
    }
  }

  return result.sort((a, b) => a.sortOrder - b.sortOrder || a.label.localeCompare(b.label));
}