"use client";

import type { ReactNode } from "react";
import { useEffect, useState } from "react";
import { createItem } from "@/lib/db/repositories/items";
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

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultName?: string;
  onSaved: () => void;
};

export function AddPantryItemDialog({ open, onOpenChange, defaultName, onSaved }: Props) {
  const [name, setName] = useState("");
  const [unit, setUnit] = useState("pcs");
  const [usualQuantity, setUsualQuantity] = useState("1");
  const [reorderLevel, setReorderLevel] = useState("0");
  const [pantryQuantity, setPantryQuantity] = useState("0");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setName(defaultName ?? "");
      setError(null);
    }
  }, [open, defaultName]);

  async function handleSave() {
    const trimmed = name.trim();
    if (!trimmed) {
      setError("Give the item a name you would say in the aisle.");
      return;
    }
    const usual = parseFloat(usualQuantity);
    const reorder = parseFloat(reorderLevel);
    const onHand = parseFloat(pantryQuantity);
    if (!Number.isFinite(usual) || usual <= 0) {
      setError("Usual buy amount should be more than zero.");
      return;
    }
    if (!Number.isFinite(reorder) || reorder < 0 || !Number.isFinite(onHand) || onHand < 0) {
      setError("Stock and reorder level need valid numbers.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await createItem({
        name: trimmed,
        unit: unit.trim() || "pcs",
        usualQuantity: usual,
        reorderLevel: reorder,
        pantryQuantity: onHand,
      });
      onSaved();
      onOpenChange(false);
      setName("");
      setPantryQuantity("0");
    } catch {
      setError("Could not save this item. Try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Add pantry item</DialogTitle>
          <DialogDescription>
            Set how much you usually buy and when it is time to restock.
          </DialogDescription>
        </DialogHeader>
        <ItemFormFields
          name={name}
          onName={setName}
          unit={unit}
          onUnit={setUnit}
          usualQuantity={usualQuantity}
          onUsual={setUsualQuantity}
          reorderLevel={reorderLevel}
          onReorder={setReorderLevel}
          pantryQuantity={pantryQuantity}
          onPantry={setPantryQuantity}
          error={error}
        />
        <DialogFooter className="gap-2 sm:gap-0">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="button" className="min-h-11" disabled={saving} onClick={() => void handleSave()}>
            {saving ? "Saving…" : "Save item"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function ItemFormFields(props: {
  name: string;
  onName: (v: string) => void;
  unit: string;
  onUnit: (v: string) => void;
  usualQuantity: string;
  onUsual: (v: string) => void;
  reorderLevel: string;
  onReorder: (v: string) => void;
  pantryQuantity: string;
  onPantry: (v: string) => void;
  error: string | null;
}) {
  return (
    <div className="flex flex-col gap-4">
      <FormField id="item-name" label="Name">
        <Input
          id="item-name"
          value={props.name}
          onChange={(e) => props.onName(e.target.value)}
          className="min-h-11"
          autoFocus
        />
      </FormField>
      <div className="grid grid-cols-2 gap-3">
        <FormField id="item-unit" label="Unit">
          <Input
            id="item-unit"
            value={props.unit}
            onChange={(e) => props.onUnit(e.target.value)}
            placeholder="pcs, kg, L"
            className="min-h-11"
          />
        </FormField>
        <FormField id="item-usual" label="Usual buy amount">
          <Input
            id="item-usual"
            inputMode="decimal"
            value={props.usualQuantity}
            onChange={(e) => props.onUsual(e.target.value)}
            className="min-h-11"
          />
        </FormField>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <FormField id="item-on-hand" label="On hand now">
          <Input
            id="item-on-hand"
            inputMode="decimal"
            value={props.pantryQuantity}
            onChange={(e) => props.onPantry(e.target.value)}
            className="min-h-11"
          />
        </FormField>
        <FormField id="item-reorder" label="Reorder at or below">
          <Input
            id="item-reorder"
            inputMode="decimal"
            value={props.reorderLevel}
            onChange={(e) => props.onReorder(e.target.value)}
            className="min-h-11"
          />
        </FormField>
      </div>
      {props.error ? (
        <p className="text-sm text-destructive" role="alert">
          {props.error}
        </p>
      ) : null}
    </div>
  );
}

function FormField({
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