"use client";

import { useCallback, useEffect, useState } from "react";
import { ChevronDown, Plus, Store as StoreIcon } from "lucide-react";
import type { Aisle, Store } from "@/lib/db/types";
import {
  createAisle,
  deleteAisle,
  listAislesForStore,
  updateAisle,
} from "@/lib/db/repositories/aisles";
import {
  createStore,
  deleteStore,
  listStores,
  updateStore,
} from "@/lib/db/repositories/stores";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export function StoresAislesPanel() {
  const [stores, setStores] = useState<Store[]>([]);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [aislesByStore, setAislesByStore] = useState<Record<string, Aisle[]>>({});
  const [newStoreName, setNewStoreName] = useState("");

  const refresh = useCallback(async () => {
    const list = await listStores();
    setStores(list);
    const map: Record<string, Aisle[]> = {};
    for (const store of list) {
      map[store.id] = await listAislesForStore(store.id);
    }
    setAislesByStore(map);
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  async function handleAddStore() {
    const name = newStoreName.trim();
    if (!name) return;
    const order = stores.length;
    await createStore({ name, sortOrder: order });
    setNewStoreName("");
    await refresh();
  }

  async function handleRenameStore(store: Store, name: string) {
    const trimmed = name.trim();
    if (!trimmed || trimmed === store.name) return;
    await updateStore(store.id, { name: trimmed });
    await refresh();
  }

  async function handleDeleteStore(store: Store) {
    if (!window.confirm(`Delete “${store.name}” and its aisle map?`)) return;
    await deleteStore(store.id);
    if (expandedId === store.id) setExpandedId(null);
    await refresh();
  }

  async function handleAddAisle(storeId: string) {
    const existing = aislesByStore[storeId] ?? [];
    const aisle = await createAisle({
      storeId,
      label: `Aisle ${existing.length + 1}`,
      sortOrder: existing.length,
    });
    setAislesByStore((prev) => ({
      ...prev,
      [storeId]: [...(prev[storeId] ?? []), aisle],
    }));
  }

  async function handleAisleLabel(aisleId: string, label: string) {
    const trimmed = label.trim();
    if (!trimmed) return;
    await updateAisle(aisleId, { label: trimmed });
    await refresh();
  }

  async function handleDeleteAisle(aisle: Aisle) {
    if (!window.confirm(`Remove aisle “${aisle.label}”?`)) return;
    await deleteAisle(aisle.id);
    await refresh();
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <StoreIcon className="size-5" aria-hidden />
          Stores & aisles
        </CardTitle>
        <CardDescription>
          Label each aisle in walk order so Run sorts your list the way you move
          through the store.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="flex flex-col gap-2 sm:flex-row">
          <NewStoreField newStoreName={newStoreName} onNewStoreName={setNewStoreName} />
          <Button type="button" className="min-h-11 shrink-0" onClick={() => void handleAddStore()}>
            <Plus aria-hidden />
            Add store
          </Button>
        </div>

        {stores.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No stores yet—add the market you visit most, then list its aisles.
          </p>
        ) : null}

        <ul className="flex flex-col gap-2">
          {stores.map((store) => {
            const open = expandedId === store.id;
            const aisles = aislesByStore[store.id] ?? [];
            return (
              <li key={store.id} className="rounded-xl border border-border">
                <button
                  type="button"
                  className="flex min-h-11 w-full items-center justify-between gap-2 px-3 py-3 text-left"
                  onClick={() => setExpandedId(open ? null : store.id)}
                  aria-expanded={open}
                >
                  <StoreNameEditor
                    name={store.name}
                    onCommit={(name) => void handleRenameStore(store, name)}
                  />
                  <ChevronDown
                    className={`size-4 shrink-0 transition-transform ${open ? "rotate-180" : ""}`}
                    aria-hidden
                  />
                </button>
                {open ? (
                  <div className="flex flex-col gap-3 border-t border-border px-3 py-3">
                    <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                      Aisles (walk order)
                    </p>
                    <ol className="flex flex-col gap-2">
                      {aisles.map((aisle, index) => (
                        <li key={aisle.id} className="flex items-center gap-2">
                          <span className="w-6 text-sm text-muted-foreground">{index + 1}.</span>
                          <Input
                            value={aisle.label}
                            onChange={(e) =>
                              setAislesByStore((prev) => ({
                                ...prev,
                                [store.id]: (prev[store.id] ?? []).map((a) =>
                                  a.id === aisle.id ? { ...a, label: e.target.value } : a,
                                ),
                              }))
                            }
                            onBlur={(e) =>
                              void handleAisleLabel(aisle.id, e.target.value)
                            }
                            className="min-h-11 flex-1"
                            aria-label={`Aisle ${index + 1} label`}
                          />
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="min-h-11"
                            onClick={() => void handleDeleteAisle(aisle)}
                          >
                            Remove
                          </Button>
                        </li>
                      ))}
                    </ol>
                    <Button
                      type="button"
                      variant="outline"
                      className="min-h-11 w-full"
                      onClick={() => void handleAddAisle(store.id)}
                    >
                      <Plus aria-hidden />
                      Add aisle
                    </Button>
                    <Button
                      type="button"
                      variant="destructive"
                      className="min-h-11 w-full"
                      onClick={() => void handleDeleteStore(store)}
                    >
                      Delete store
                    </Button>
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      </CardContent>
    </Card>
  );
}

function NewStoreField({
  newStoreName,
  onNewStoreName,
}: {
  newStoreName: string;
  onNewStoreName: (v: string) => void;
}) {
  return (
    <div className="flex flex-1 flex-col gap-1.5">
      <Label htmlFor="new-store">New store name</Label>
      <Input
        id="new-store"
        value={newStoreName}
        onChange={(e) => onNewStoreName(e.target.value)}
        placeholder="e.g. SM Makati"
        className="min-h-11"
      />
    </div>
  );
}

function StoreNameEditor({
  name,
  onCommit,
}: {
  name: string;
  onCommit: (name: string) => void;
}) {
  const [value, setValue] = useState(name);
  useEffect(() => setValue(name), [name]);
  return (
    <Input
      value={value}
      onChange={(e) => setValue(e.target.value)}
      onBlur={() => onCommit(value)}
      onClick={(e) => e.stopPropagation()}
      className="min-h-11 flex-1 border-0 bg-transparent font-medium shadow-none focus-visible:ring-0"
      aria-label="Store name"
    />
  );
}