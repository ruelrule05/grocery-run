"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { AlertCircle, PackageOpen, Plus, Search } from "lucide-react";
import type { Item } from "@/lib/db/types";
import { searchItemsByName } from "@/lib/db/repositories/items";
import { getLatestPriceForItem } from "@/lib/db/repositories/prices";
import { formatMoney, formatQuantity } from "@/lib/format-currency";
import { itemNeedsReorder } from "@/lib/item-helpers";
import { PlaceholderPanel } from "@/components/placeholder-panel";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { AddPantryItemDialog } from "@/components/pantry/add-pantry-item-dialog";
import { PantryItemSheet } from "@/components/pantry/pantry-item-sheet";

type PantryRow = Item & { lastUnitPrice: number | null };

export function PantryView({ currency }: { currency: string }) {
  const [query, setQuery] = useState("");
  const [rows, setRows] = useState<PantryRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [addOpen, setAddOpen] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const items = await searchItemsByName(query);
    const withPrices = await Promise.all(
      items.map(async (item) => {
        const latest = await getLatestPriceForItem(item.id);
        return {
          ...item,
          lastUnitPrice: latest?.unitPrice ?? null,
        };
      }),
    );
    setRows(withPrices);
    setLoading(false);
  }, [query]);

  useEffect(() => {
    const handle = window.setTimeout(() => {
      void load();
    }, query ? 200 : 0);
    return () => window.clearTimeout(handle);
  }, [load, query]);

  const selected = useMemo(
    () => rows.find((r) => r.id === selectedId) ?? null,
    [rows, selectedId],
  );

  const reorderCount = rows.filter((r) => itemNeedsReorder(r)).length;

  return (
    <>
      <h2 className="sr-only">Pantry search</h2>
      <PantrySearchBar query={query} onQueryChange={setQuery} />

      {!loading && rows.length === 0 && !query.trim() ? (
        <PlaceholderPanel title="Your shelf is empty">
          <p className="mb-4">
            Add what you keep at home—name, unit, how much you usually buy, and
            when to restock. Items from receipts land here too once setup ships.
          </p>
          <Button
            type="button"
            className="min-h-11 w-full"
            onClick={() => setAddOpen(true)}
          >
            Add your first item
          </Button>
        </PlaceholderPanel>
      ) : null}

      {!loading && rows.length === 0 && query.trim() ? (
        <PlaceholderPanel title="No matches on the shelf">
          <p>Try another spelling, or add a new item with that name.</p>
        </PlaceholderPanel>
      ) : null}

      {reorderCount > 0 && rows.length > 0 ? (
        <div className="flex items-start gap-2 rounded-lg border border-border bg-muted/40 px-3 py-2.5 text-sm">
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
          <p>
            <span className="font-medium">{reorderCount}</span>{" "}
            {reorderCount === 1 ? "item needs" : "items need"} restock. They can
            hop onto your next Run when you buy them often enough.
          </p>
        </div>
      ) : null}

      {loading ? (
        <PlaceholderPanel title="Checking the shelf">
          <p>Reading items saved on this device…</p>
        </PlaceholderPanel>
      ) : null}

      <ul className="flex flex-col gap-2">
        {rows.map((item) => (
          <li key={item.id}>
            <button
              type="button"
              className="flex min-h-11 w-full items-center gap-3 rounded-xl border border-border bg-card px-3 py-3 text-left transition-colors hover:bg-muted/50"
              onClick={() => setSelectedId(item.id)}
            >
              <PackageOpen className="size-5 shrink-0 text-muted-foreground" aria-hidden />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-medium">{item.name}</span>
                  {itemNeedsReorder(item) ? (
                    <Badge variant="secondary">Reorder</Badge>
                  ) : null}
                </div>
                <p className="text-sm text-muted-foreground">
                  On hand:{" "}
                  {formatQuantity(item.pantryQuantity, item.unit)}
                  {item.lastUnitPrice != null
                    ? ` · Last paid ${formatMoney(item.lastUnitPrice, currency)}`
                    : ""}
                </p>
              </div>
            </button>
          </li>
        ))}
      </ul>

      <Button
        type="button"
        variant="outline"
        className="min-h-11 w-full"
        onClick={() => setAddOpen(true)}
      >
        <Plus aria-hidden />
        Add item
      </Button>

      <AddPantryItemDialog
        open={addOpen}
        onOpenChange={setAddOpen}
        defaultName={query.trim() || undefined}
        onSaved={() => {
          void load();
        }}
      />

      <PantryItemSheet
        itemId={selected?.id ?? null}
        currency={currency}
        open={selectedId != null}
        onOpenChange={(open) => {
          if (!open) setSelectedId(null);
        }}
        onUpdated={() => {
          void load();
        }}
      />
    </>
  );
}

function PantrySearchBar({
  query,
  onQueryChange,
}: {
  query: string;
  onQueryChange: (value: string) => void;
}) {
  return (
    <div className="relative">
      <Search
        className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
        aria-hidden
      />
      <Input
        type="search"
        value={query}
        onChange={(e) => onQueryChange(e.target.value)}
        placeholder="Search pantry"
        className="min-h-11 pl-9"
        aria-label="Search pantry"
      />
    </div>
  );
}