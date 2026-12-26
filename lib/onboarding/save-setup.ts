import { todayDateString } from "@/lib/db/id";
import * as items from "@/lib/db/repositories/items";
import * as receipts from "@/lib/db/repositories/receipts";
import * as settings from "@/lib/db/repositories/settings";
import * as stores from "@/lib/db/repositories/stores";
import type { SetupDraft, SetupLineDraft } from "./setup-draft";

function validLines(lines: SetupLineDraft[]): SetupLineDraft[] {
  return lines.filter(
    (line) =>
      line.included &&
      line.name.trim().length > 0 &&
      line.quantity > 0 &&
      line.lineTotal >= 0,
  );
}

async function findOrCreateItem(name: string, quantity: number) {
  const trimmed = name.trim();
  const all = await items.listItems();
  const existing = all.find((item) => item.name.toLowerCase() === trimmed.toLowerCase());
  if (existing) {
    return items.updateItem(existing.id, {
      pantryQuantity: existing.pantryQuantity + quantity,
      usualQuantity: existing.usualQuantity || quantity,
    });
  }
  return items.createItem({
    name: trimmed,
    unit: "pcs",
    usualQuantity: quantity,
    reorderLevel: 0,
    pantryQuantity: quantity,
  });
}

async function resolveStore(storeName: string) {
  const trimmed = storeName.trim();
  if (trimmed) {
    const existing = (await stores.listStores()).find(
      (store) => store.name.toLowerCase() === trimmed.toLowerCase(),
    );
    if (existing) {
      return existing;
    }
    const list = await stores.listStores();
    return stores.createStore({
      name: trimmed,
      sortOrder: list.length,
    });
  }

  const fallbackName = "My store";
  const list = await stores.listStores();
  const existing = list.find((store) => store.name === fallbackName);
  if (existing) {
    return existing;
  }
  return stores.createStore({ name: fallbackName, sortOrder: list.length });
}

/** Persists reviewed lines, then marks onboarding complete. */
export async function saveSetupDraft(draft: SetupDraft): Promise<void> {
  const selected = validLines(draft.lines);
  const store = await resolveStore(draft.storeName);
  const purchasedOn = draft.purchasedOn || todayDateString();

  if (selected.length > 0) {
    const receiptLines: Array<{
      itemId: string;
      name: string;
      quantity: number;
      lineTotal: number;
      recordPrice: boolean;
    }> = [];

    for (const line of selected) {
      const item = await findOrCreateItem(line.name, line.quantity);
      receiptLines.push({
        itemId: item.id,
        name: item.name,
        quantity: line.quantity,
        lineTotal: line.lineTotal,
        recordPrice: line.lineTotal > 0,
      });
    }

    await receipts.createReceiptWithLines({
      storeId: store.id,
      purchasedOn,
      lines: receiptLines.map((line) => ({
        receiptId: "",
        itemId: line.itemId,
        name: line.name,
        quantity: line.quantity,
        lineTotal: line.lineTotal,
        recordPrice: line.recordPrice,
      })),
    });
  }

  await settings.completeOnboarding();
}