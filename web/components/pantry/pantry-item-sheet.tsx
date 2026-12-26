"use client";

import type { ReactNode } from "react";
import { useEffect, useState } from "react";
import type { Aisle, Item, Store } from "@/lib/db/types";
import {
  deleteItem,
  getItem,
  getItemAisleForStore,
  setItemAisleForStore,
  updateItem,
} from "@/lib/db/repositories/items";
import { listAislesForStore } from "@/lib/db/repositories/aisles";
import { listStores } from "@/lib/db/repositories/stores";
import { getLatestPriceForItem } from "@/lib/db/repositories/prices";
import { formatMoney, formatQuantity } from "@/lib/format-currency";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";

type Props = {
  itemId: string | null;
  currency: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUpdated: () => void;
};

export function PantryItemSheet({
  itemId,
  currency,
  open,
  onOpenChange,
  onUpdated,
}: Props) {
  const [item, setItem] = useState<Item | null>(null);
  const [lastPrice, setLastPrice] = useState<number | null>(null);
  const [pantryQuantity, setPantryQuantity] = useState("");
  const [usualQuantity, setUsualQuantity] = useState("");
  const [reorderLevel, setReorderLevel] = useState("");
  const [unit, setUnit] = useState("");
  const [saving, setSaving] = useState(false);
  const [stores, setStores] = useState<Store[]>([]);
  const [placementStoreId, setPlacementStoreId] = useState<string | null>(null);
  const [aisles, setAisles] = useState<Aisle[]>([]);
  const [aisleId, setAisleId] = useState<string | null>(null);

  useEffect(() => {
    if (!open || !itemId) {
      setItem(null);
      return;
    }
    void (async () => {
      const [loaded, storeList] = await Promise.all([getItem(itemId), listStores()]);
      if (!loaded) return;
      const latest = await getLatestPriceForItem(itemId);
      setItem(loaded);
      setStores(storeList);
      setLastPrice(latest?.unitPrice ?? null);
      setPantryQuantity(String(loaded.pantryQuantity));
      setUsualQuantity(String(loaded.usualQuantity));
      setReorderLevel(String(loaded.reorderLevel));
      setUnit(loaded.unit);

      const defaultStore = storeList[0]?.id ?? null;
      setPlacementStoreId(defaultStore);
      if (defaultStore) {
        const [storeAisles, placement] = await Promise.all([
          listAislesForStore(defaultStore),
          getItemAisleForStore(itemId, defaultStore),
        ]);
        setAisles(storeAisles);
        setAisleId(placement?.aisleId ?? null);
      }
    })();
  }, [open, itemId]);

  useEffect(() => {
    if (!placementStoreId || !itemId) return;
    void (async () => {
      const [storeAisles, placement] = await Promise.all([
        listAislesForStore(placementStoreId),
        getItemAisleForStore(itemId, placementStoreId),
      ]);
      setAisles(storeAisles);
      setAisleId(placement?.aisleId ?? null);
    })();
  }, [placementStoreId, itemId]);

  async function handleSave() {
    if (!item) return;
    const onHand = parseFloat(pantryQuantity);
    const usual = parseFloat(usualQuantity);
    const reorder = parseFloat(reorderLevel);
    if (
      !Number.isFinite(onHand) ||
      onHand < 0 ||
      !Number.isFinite(usual) ||
      usual <= 0 ||
      !Number.isFinite(reorder) ||
      reorder < 0
    ) {
      return;
    }
    setSaving(true);
    try {
      await updateItem(item.id, {
        pantryQuantity: onHand,
        usualQuantity: usual,
        reorderLevel: reorder,
        unit: unit.trim() || item.unit,
      });
      if (placementStoreId && aisleId) {
        await setItemAisleForStore({
          itemId: item.id,
          storeId: placementStoreId,
          aisleId,
        });
      }
      onUpdated();
      onOpenChange(false);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!item) return;
    if (!window.confirm(`Remove “${item.name}” from your pantry?`)) return;
    await deleteItem(item.id);
    onUpdated();
    onOpenChange(false);
  }

  const needsReorder =
    item &&
    (parseFloat(pantryQuantity) || item.pantryQuantity) <=
      (parseFloat(reorderLevel) || item.reorderLevel);

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="max-h-[90dvh] overflow-y-auto rounded-t-2xl">
        <SheetHeader>
          <SheetTitle className="flex flex-wrap items-center gap-2">
            {item?.name ?? "Item"}
            {needsReorder ? <Badge variant="secondary">Reorder</Badge> : null}
          </SheetTitle>
          <SheetDescription>
            {lastPrice != null
              ? `Last paid ${formatMoney(lastPrice, currency)} per unit`
              : "No price recorded yet for this item."}
          </SheetDescription>
        </SheetHeader>

        {item ? (
          <div className="flex flex-col gap-4 px-4">
            <div className="grid grid-cols-2 gap-3">
              <Field id="edit-on-hand" label="On hand">
                <Input
                  id="edit-on-hand"
                  inputMode="decimal"
                  value={pantryQuantity}
                  onChange={(e) => setPantryQuantity(e.target.value)}
                  className="min-h-11"
                />
              </Field>
              <Field id="edit-unit" label="Unit">
                <Input
                  id="edit-unit"
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  className="min-h-11"
                />
              </Field>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Field id="edit-usual" label="Usual buy">
                <Input
                  id="edit-usual"
                  inputMode="decimal"
                  value={usualQuantity}
                  onChange={(e) => setUsualQuantity(e.target.value)}
                  className="min-h-11"
                />
              </Field>
              <Field id="edit-reorder" label="Reorder at or below">
                <Input
                  id="edit-reorder"
                  inputMode="decimal"
                  value={reorderLevel}
                  onChange={(e) => setReorderLevel(e.target.value)}
                  className="min-h-11"
                />
              </Field>
            </div>

            {stores.length > 0 ? (
              <StoreAislePlacement
                stores={stores}
                placementStoreId={placementStoreId}
                onStoreChange={setPlacementStoreId}
                aisles={aisles}
                aisleId={aisleId}
                onAisleChange={setAisleId}
              />
            ) : (
              <p className="text-sm text-muted-foreground">
                Add a store under Settings to map this item to an aisle for Run.
              </p>
            )}
          </div>
        ) : null}

        <SheetFooter className="flex-col gap-2 sm:flex-col">
          <Button
            type="button"
            className="min-h-11 w-full"
            disabled={saving || !item}
            onClick={() => void handleSave()}
          >
            Save changes
          </Button>
          <Button
            type="button"
            variant="destructive"
            className="min-h-11 w-full"
            disabled={!item}
            onClick={() => void handleDelete()}
          >
            Remove item
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}

function StoreAislePlacement({
  stores,
  placementStoreId,
  onStoreChange,
  aisles,
  aisleId,
  onAisleChange,
}: {
  stores: Store[];
  placementStoreId: string | null;
  onStoreChange: (id: string | null) => void;
  aisles: Aisle[];
  aisleId: string | null;
  onAisleChange: (id: string | null) => void;
}) {
  return (
    <div className="flex flex-col gap-3 rounded-lg border border-border p-3">
      <p className="text-sm font-medium">Aisle for Run</p>
      <Field id="placement-store" label="Store">
        <Select
          items={stores.map((store) => ({ value: store.id, label: store.name }))}
          value={placementStoreId ?? undefined}
          onValueChange={(value) => onStoreChange(value ?? null)}
        >
          <SelectTrigger id="placement-store" className="min-h-11 w-full">
            <SelectValue placeholder="Store" />
          </SelectTrigger>
          <SelectContent>
            {stores.map((store) => (
              <SelectItem key={store.id} value={store.id}>
                {store.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>
      <Field id="placement-aisle" label="Aisle">
        <Select
          items={aisles.map((aisle) => ({ value: aisle.id, label: aisle.label }))}
          value={aisleId ?? undefined}
          onValueChange={(value) => onAisleChange(value ?? null)}
          disabled={aisles.length === 0}
        >
          <SelectTrigger id="placement-aisle" className="min-h-11 w-full">
            <SelectValue
              placeholder={aisles.length ? "Choose aisle" : "Add aisles in Settings"}
            />
          </SelectTrigger>
          <SelectContent>
            {aisles.map((aisle) => (
              <SelectItem key={aisle.id} value={aisle.id}>
                {aisle.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>
    </div>
  );
}

function Field({
  id,
  label,
  children,
}: {
  id: string;
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      {children}
    </div>
  );
}