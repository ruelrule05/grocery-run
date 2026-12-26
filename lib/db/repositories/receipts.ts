import { createId, nowIso } from "../id";
import { getDb } from "../database";
import { addPriceRecord } from "./prices";
import type { NewReceipt, NewReceiptLine, Receipt, ReceiptLine } from "../types";

export type ReceiptWithLines = Receipt & { lines: ReceiptLine[] };

export async function listReceiptsForStore(storeId: string): Promise<Receipt[]> {
  const db = getDb();
  return db.receipts.where("storeId").equals(storeId).reverse().sortBy("purchasedOn");
}

export async function getReceipt(id: string): Promise<Receipt | undefined> {
  return getDb().receipts.get(id);
}

export async function getReceiptWithLines(id: string): Promise<ReceiptWithLines | undefined> {
  const receipt = await getReceipt(id);
  if (!receipt) {
    return undefined;
  }
  const lines = await listReceiptLines(id);
  return { ...receipt, lines };
}

export async function listReceiptLines(receiptId: string): Promise<ReceiptLine[]> {
  return getDb().receiptLines.where("receiptId").equals(receiptId).toArray();
}

export type CreateReceiptInput = NewReceipt & {
  lines: Array<
    NewReceiptLine & {
      /** When set, also writes a {@link PriceRecord} for this line. */
      recordPrice?: boolean;
    }
  >;
};

export async function createReceiptWithLines(input: CreateReceiptInput): Promise<ReceiptWithLines> {
  const db = getDb();
  const receiptId = createId();
  const createdAt = nowIso();
  const receipt: Receipt = {
    id: receiptId,
    storeId: input.storeId,
    purchasedOn: input.purchasedOn,
    createdAt,
  };

  const lines: ReceiptLine[] = input.lines.map((line) => ({
    id: createId(),
    receiptId,
    itemId: line.itemId,
    name: line.name,
    quantity: line.quantity,
    lineTotal: line.lineTotal,
  }));

  await db.transaction("rw", db.receipts, db.receiptLines, db.priceRecords, async () => {
    await db.receipts.add(receipt);
    await db.receiptLines.bulkAdd(lines);

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const source = input.lines[i];
      if (source.recordPrice === false || !line.itemId || line.quantity <= 0) {
        continue;
      }
      const unitPrice = line.lineTotal / line.quantity;
      await addPriceRecord(
        {
          itemId: line.itemId,
          storeId: input.storeId,
          receiptLineId: line.id,
          recordedAt: createdAt,
          unitPrice,
          quantity: line.quantity,
        },
        db,
      );
    }
  });

  return { ...receipt, lines };
}

export async function deleteReceipt(id: string): Promise<void> {
  const db = getDb();
  await db.transaction("rw", db.receipts, db.receiptLines, db.priceRecords, async () => {
    const lines = await db.receiptLines.where("receiptId").equals(id).toArray();
    const lineIds = lines.map((l) => l.id);
    if (lineIds.length > 0) {
      await db.priceRecords.where("receiptLineId").anyOf(lineIds).delete();
    }
    await db.receiptLines.where("receiptId").equals(id).delete();
    await db.receipts.delete(id);
  });
}