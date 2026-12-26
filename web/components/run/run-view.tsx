"use client";

import { useCallback, useEffect, useState } from "react";
import { MapPin, Plus, Receipt } from "lucide-react";
import type { ShoppingListEntry, Store } from "@/lib/db/types";
import { listAislesForStore } from "@/lib/db/repositories/aisles";
import { getItem } from "@/lib/db/repositories/items";
import { listItemAislesForStore } from "@/lib/db/repositories/items";
import {
  listShoppingListForStore,
  removeShoppingListEntry,
  updateShoppingListEntry,
} from "@/lib/db/repositories/shopping-list";
import { listStores } from "@/lib/db/repositories/stores";
import { syncReorderSuggestionsForStore } from "@/lib/reorder";
import {
  groupRunListByAisle,
  UNMAPPED_AISLE_ID,
  type RunListRow,
} from "@/lib/run-aisle-groups";
import { formatQuantity } from "@/lib/format-currency";
import { PlaceholderPanel } from "@/components/placeholder-panel";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { AddToRunDialog } from "@/components/run/add-to-run-dialog";
import { RecordPurchaseDialog } from "@/components/run/record-purchase-dialog";

const STORAGE_KEY = "grocery-run-selected-store";

export function RunView({ currency }: { currency: string }) {
  const [stores, setStores] = useState<Store[]>([]);
  const [storeId, setStoreId] = useState<string | null>(null);
  const [entries, setEntries] = useState<ShoppingListEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [addOpen, setAddOpen] = useState(false);
  const [recordOpen, setRecordOpen] = useState(false);
  const [groups, setGroups] = useState<ReturnType<typeof groupRunListByAisle>>([]);

  const loadStores = useCallback(async () => {
    const list = await listStores();
    setStores(list);
    if (list.length === 0) {
      setStoreId(null);
      return;
    }
    const saved =
      typeof window !== "undefined" ? window.localStorage.getItem(STORAGE_KEY) : null;
    const pick =
      saved && list.some((s) => s.id === saved) ? saved : list[0].id;
    setStoreId(pick);
  }, []);

  const loadList = useCallback(async (activeStoreId: string) => {
    await syncReorderSuggestionsForStore(activeStoreId);
    const [list, aisles, placements] = await Promise.all([
      listShoppingListForStore(activeStoreId),
      listAislesForStore(activeStoreId),
      listItemAislesForStore(activeStoreId),
    ]);
    setEntries(list);

    const placementByItem = new Map(placements.map((p) => [p.itemId, p.aisleId]));
    const rows: RunListRow[] = [];
    for (const entry of list) {
      const item = await getItem(entry.itemId);
      if (!item) continue;
      const aisleId = placementByItem.get(item.id) ?? UNMAPPED_AISLE_ID;
      rows.push({ entry, item, aisleId });
    }
    setGroups(groupRunListByAisle(rows, aisles));
  }, []);

  useEffect(() => {
    void (async () => {
      setLoading(true);
      await loadStores();
      setLoading(false);
    })();
  }, [loadStores]);

  useEffect(() => {
    if (!storeId) return;
    window.localStorage.setItem(STORAGE_KEY, storeId);
    void loadList(storeId);
  }, [storeId, loadList]);

  const checkedCount = entries.filter((e) => e.checked).length;
  const activeStore = stores.find((s) => s.id === storeId);

  async function toggleChecked(entry: ShoppingListEntry, checked: boolean) {
    await updateShoppingListEntry(entry.id, { checked });
    if (storeId) void loadList(storeId);
  }

  async function removeEntry(entryId: string) {
    await removeShoppingListEntry(entryId);
    if (storeId) void loadList(storeId);
  }

  if (loading) {
    return (
      <PlaceholderPanel title="Loading your route">
        <p>Pulling stores and your shopping list from this device…</p>
      </PlaceholderPanel>
    );
  }

  if (stores.length === 0) {
    return (
      <PlaceholderPanel title="Add a store first">
        <p className="mb-4">
          Each store keeps its own aisle map so your list follows the floor plan,
          not the alphabet. Head to Settings → Stores & aisles to add one.
        </p>
      </PlaceholderPanel>
    );
  }

  return (
    <>
      <div className="flex flex-col gap-2">
        <label className="text-sm font-medium" htmlFor="run-store">
          Store for this trip
        </label>
        <Select
          items={stores.map((store) => ({ value: store.id, label: store.name }))}
          value={storeId ?? undefined}
          onValueChange={(value) => {
            if (value) setStoreId(value);
          }}
        >
          <SelectTrigger id="run-store" className="min-h-11 w-full">
            <MapPin className="size-4 text-muted-foreground" aria-hidden />
            <SelectValue placeholder="Choose store" />
          </SelectTrigger>
          <SelectContent>
            {stores.map((store) => (
              <SelectItem key={store.id} value={store.id}>
                {store.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {groups.length === 0 ? (
        <PlaceholderPanel title="Nothing on the list yet">
          <p className="mb-4">
            When often-bought pantry items hit their reorder level, they show up
            here sorted for {activeStore?.name ?? "this store"}—not
            alphabetically.
          </p>
          <Button
            type="button"
            className="min-h-11 w-full"
            onClick={() => setAddOpen(true)}
          >
            Add from pantry
          </Button>
        </PlaceholderPanel>
      ) : (
        <>
          {groups.map((group) => (
            <section key={group.aisleId} className="flex flex-col gap-2">
              <h2 className="sticky top-0 z-10 -mx-4 bg-background/95 px-4 py-2 text-sm font-semibold tracking-wide text-muted-foreground backdrop-blur-sm">
                {group.label}
              </h2>
              <ul className="flex flex-col gap-2">
                {group.rows.map(({ entry, item }) => (
                  <li
                    key={entry.id}
                    className="flex items-center gap-3 rounded-xl border border-border bg-card px-3 py-3"
                  >
                    <Checkbox
                      checked={entry.checked}
                      onCheckedChange={(value) =>
                        void toggleChecked(entry, value === true)
                      }
                      aria-label={`Got ${item.name}`}
                      className="size-5"
                    />
                    <div className="min-w-0 flex-1">
                      <p
                        className={
                          entry.checked
                            ? "font-medium text-muted-foreground line-through"
                            : "font-medium"
                        }
                      >
                        {item.name}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        Buy {formatQuantity(entry.quantity, item.unit)}
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="min-h-11 shrink-0 text-muted-foreground"
                      onClick={() => void removeEntry(entry.id)}
                    >
                      Remove
                    </Button>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </>
      )}

      <div className="mt-auto flex flex-col gap-2 pt-2">
        <Button
          type="button"
          variant="outline"
          className="min-h-11 w-full"
          onClick={() => setAddOpen(true)}
          disabled={!storeId}
        >
          <Plus aria-hidden />
          Add from pantry
        </Button>
        <Button
          type="button"
          className="min-h-11 w-full"
          disabled={checkedCount === 0 || !storeId}
          onClick={() => setRecordOpen(true)}
        >
          <Receipt aria-hidden />
          Record what you paid ({checkedCount})
        </Button>
      </div>

      {storeId ? (
        <>
          <AddToRunDialog
            open={addOpen}
            onOpenChange={setAddOpen}
            storeId={storeId}
            onAdded={() => void loadList(storeId)}
          />
          <RecordPurchaseDialog
            open={recordOpen}
            onOpenChange={setRecordOpen}
            storeId={storeId}
            entries={entries}
            currency={currency}
            onRecorded={() => void loadList(storeId)}
          />
        </>
      ) : null}
    </>
  );
}