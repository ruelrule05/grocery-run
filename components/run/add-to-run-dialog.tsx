"use client";

import { useEffect, useState } from "react";
import type { Item } from "@/lib/db/types";
import { listItems } from "@/lib/db/repositories/items";
import { addShoppingListEntry, listShoppingListForStore } from "@/lib/db/repositories/shopping-list";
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

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  storeId: string;
  onAdded: () => void;
};

export function AddToRunDialog({ open, onOpenChange, storeId, onAdded }: Props) {
  const [query, setQuery] = useState("");
  const [items, setItems] = useState<Item[]>([]);
  const [onList, setOnList] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (!open) return;
    void (async () => {
      const [all, list] = await Promise.all([
        listItems(),
        listShoppingListForStore(storeId),
      ]);
      setItems(all);
      setOnList(new Set(list.map((e) => e.itemId)));
      setQuery("");
    })();
  }, [open, storeId]);

  const filtered = items.filter((item) =>
    item.name.toLowerCase().includes(query.trim().toLowerCase()),
  );

  async function handlePick(item: Item) {
    await addShoppingListEntry({
      storeId,
      itemId: item.id,
      quantity: item.usualQuantity,
    });
    onAdded();
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85dvh] max-w-md overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Add to this run</DialogTitle>
          <DialogDescription>
            Pick from your pantry. Quantity defaults to the usual buy amount.
          </DialogDescription>
        </DialogHeader>
        <Input
          type="search"
          placeholder="Search pantry"
          className="min-h-11"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label="Search pantry items"
        />
        <ul className="flex max-h-64 flex-col gap-1 overflow-y-auto">
          {filtered.map((item) => {
            const already = onList.has(item.id);
            return (
              <li key={item.id}>
                <button
                  type="button"
                  disabled={already}
                  className="flex min-h-11 w-full flex-col items-start rounded-lg px-2 py-2 text-left hover:bg-muted disabled:opacity-50"
                  onClick={() => void handlePick(item)}
                >
                  <span className="font-medium">{item.name}</span>
                  <span className="text-sm text-muted-foreground">
                    {already
                      ? "Already on the list"
                      : `Buy ${formatQuantity(item.usualQuantity, item.unit)}`}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Done
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}