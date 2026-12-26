import { todayDateString } from "@/lib/db/id";
import { getItem, updateItem } from "@/lib/db/repositories/items";
import { createReceiptWithLines } from "@/lib/db/repositories/receipts";
import {
  clearCheckedShoppingListEntries,
  getShoppingListEntry,
} from "@/lib/db/repositories/shopping-list";

export type LinePaymentInput = {
  entryId: string;
  lineTotal: number;
};

export async function recordRunPurchase(
  storeId: string,
  lines: LinePaymentInput[],
): Promise<void> {
  const receiptLines: Array<{
    itemId: string;
    name: string;
    quantity: number;
    lineTotal: number;
    recordPrice: boolean;
  }> = [];
  const pantryUpdates: Array<{ itemId: string; addQuantity: number }> = [];

  for (const line of lines) {
    if (line.lineTotal < 0 || !Number.isFinite(line.lineTotal)) continue;
    const entry = await getShoppingListEntry(line.entryId);
    if (!entry || entry.storeId !== storeId || !entry.checked) continue;
    const item = await getItem(entry.itemId);
    if (!item) continue;
    receiptLines.push({
      itemId: item.id,
      name: item.name,
      quantity: entry.quantity,
      lineTotal: line.lineTotal,
      recordPrice: line.lineTotal > 0 && entry.quantity > 0,
    });
    pantryUpdates.push({ itemId: item.id, addQuantity: entry.quantity });
  }

  if (receiptLines.length === 0) {
    return;
  }

  await createReceiptWithLines({
    storeId,
    purchasedOn: todayDateString(),
    lines: receiptLines.map((line) => ({
      receiptId: "",
      itemId: line.itemId,
      name: line.name,
      quantity: line.quantity,
      lineTotal: line.lineTotal,
      recordPrice: line.recordPrice,
    })),
  });

  for (const { itemId, addQuantity } of pantryUpdates) {
    const item = await getItem(itemId);
    if (!item) continue;
    await updateItem(item.id, {
      pantryQuantity: item.pantryQuantity + addQuantity,
    });
  }

  await clearCheckedShoppingListEntries(storeId);
}