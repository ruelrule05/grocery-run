"use client";

import { useEffect, useState } from "react";
import type { Item, ShoppingListEntry } from "@/lib/db/types";
import { getItem } from "@/lib/db/repositories/items";
import { recordRunPurchase } from "@/lib/complete-run";
import { formatQuantity } from "@/lib/format-currency";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type Row = {
  entry: ShoppingListEntry;
  item: Item;
  lineTotal: string;
};

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  storeId: string;
  entries: ShoppingListEntry[];
  currency: string;
  onRecorded: () => void;
};

export function RecordPurchaseDialog({
  open,
  onOpenChange,
  storeId,
  entries,
  onRecorded,
}: Props) {
  const [rows, setRows] = useState<Row[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    void (async () => {
      const checked = entries.filter((e) => e.checked);
      const loaded: Row[] = [];
      for (const entry of checked) {
        const item = await getItem(entry.itemId);
        if (!item) continue;
        loaded.push({ entry, item, lineTotal: "" });
      }
      setRows(loaded);
      setError(null);
    })();
  }, [open, entries]);

  async function handleSave() {
    const payments = rows
      .map((row) => ({
        entryId: row.entry.id,
        lineTotal: parseFloat(row.lineTotal),
      }))
      .filter((p) => Number.isFinite(p.lineTotal) && p.lineTotal >= 0);

    if (payments.length === 0) {
      setError("Enter what you paid for at least one checked item.");
      return;
    }

    setSaving(true);
    setError(null);
    try {
      await recordRunPurchase(storeId, payments);
      onRecorded();
      onOpenChange(false);
    } catch {
      setError("Could not save this trip. Try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85dvh] max-w-md overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Record what you paid</DialogTitle>
          <DialogDescription>
            Totals update price history and restock your pantry counts. Leave a
            line blank to skip it.
          </DialogDescription>
        </DialogHeader>

        <ul className="flex flex-col gap-4">
          {rows.map((row, index) => (
            <li key={row.entry.id} className="flex flex-col gap-1.5">
              <Label htmlFor={`line-${row.entry.id}`}>
                {row.item.name} · {formatQuantity(row.entry.quantity, row.item.unit)}
              </Label>
              <Input
                id={`line-${row.entry.id}`}
                inputMode="decimal"
                placeholder="Line total"
                className="min-h-11"
                value={row.lineTotal}
                onChange={(e) => {
                  const value = e.target.value;
                  setRows((prev) =>
                    prev.map((r, i) => (i === index ? { ...r, lineTotal: value } : r)),
                  );
                }}
              />
            </li>
          ))}
        </ul>

        {rows.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Check off items in the aisle first, then come back to log totals.
          </p>
        ) : null}

        {error ? (
          <p className="text-sm text-destructive" role="alert">
            {error}
          </p>
        ) : null}

        <DialogFooter className="gap-2 sm:gap-0">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            type="button"
            className="min-h-11"
            disabled={saving || rows.length === 0}
            onClick={() => void handleSave()}
          >
            {saving ? "Saving…" : "Save trip"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}