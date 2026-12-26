"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { ArrowLeft, Plus, Trash2 } from "lucide-react";
import { ScreenHeader } from "@/components/screen-header";
import { SetupShell } from "@/components/setup/setup-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  createEmptySetupDraft,
  newManualLine,
  readSetupDraft,
  writeSetupDraft,
  type SetupDraft,
  type SetupLineDraft,
} from "@/lib/onboarding/setup-draft";
import { saveSetupDraft } from "@/lib/onboarding/save-setup";

export default function SetupReviewPage() {
  const router = useRouter();
  const [draft, setDraft] = useState<SetupDraft>(
    () => readSetupDraft() ?? createEmptySetupDraft(),
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const includedCount = useMemo(
    () => draft?.lines.filter((line) => line.included).length ?? 0,
    [draft],
  );

  const updateDraft = (next: SetupDraft) => {
    setDraft(next);
    writeSetupDraft(next);
  };

  const patchLine = (id: string, patch: Partial<SetupLineDraft>) => {
    if (!draft) {
      return;
    }
    updateDraft({
      ...draft,
      lines: draft.lines.map((line) => (line.id === id ? { ...line, ...patch } : line)),
    });
  };

  const removeLine = (id: string) => {
    if (!draft) {
      return;
    }
    updateDraft({ ...draft, lines: draft.lines.filter((line) => line.id !== id) });
  };

  const addLine = () => {
    if (!draft) {
      return;
    }
    updateDraft({ ...draft, lines: [...draft.lines, newManualLine()] });
  };

  const onSave = async () => {
    if (!draft) {
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await saveSetupDraft(draft);
      router.push("/run");
    } catch {
      setError("Could not save items. Try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <SetupShell
      footer={
        <Button
          type="button"
          className="min-h-11 w-full"
          disabled={saving}
          onClick={() => void onSave()}
        >
          {saving
            ? "Saving…"
            : includedCount > 0
              ? `Save ${includedCount} item${includedCount === 1 ? "" : "s"}`
              : "Finish setup"}
        </Button>
      }
    >
      <ScreenHeader
        title="Review items"
        description="Confirm or edit each line. Uncheck lines you do not want. Name, quantity, and price are required for saved lines."
      />
      <div className="space-y-4 px-4 py-6 pb-8">
        <Button
          nativeButton={false}
          render={<Link href="/setup" />}
          variant="ghost"
          className="min-h-11 -ml-2 w-fit px-2"
        >
          <ArrowLeft data-icon="inline-start" />
          Back
        </Button>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Trip details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="store-name">Store (optional)</Label>
              <Input
                id="store-name"
                className="min-h-11"
                value={draft.storeName}
                onChange={(event) =>
                  updateDraft({ ...draft, storeName: event.target.value })
                }
                placeholder="e.g. SM Aura, Landers"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="purchase-date">Purchase date</Label>
              <Input
                id="purchase-date"
                type="date"
                className="min-h-11"
                value={draft.purchasedOn}
                onChange={(event) =>
                  updateDraft({ ...draft, purchasedOn: event.target.value })
                }
              />
            </div>
          </CardContent>
        </Card>

        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-medium">Lines to save</h2>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="min-h-11"
            onClick={addLine}
          >
            <Plus data-icon="inline-start" />
            Add line
          </Button>
        </div>

        {draft.lines.length === 0 ? (
          <p className="rounded-lg border border-dashed border-border px-4 py-6 text-sm text-muted-foreground leading-relaxed">
            No lines yet. Tap Add line to enter items by hand, or go back to scan a receipt.
          </p>
        ) : (
          <ul className="space-y-3">
            {draft.lines.map((line) => (
              <li key={line.id}>
                <Card className={line.included ? undefined : "opacity-60"}>
                  <CardContent className="space-y-3 pt-4">
                    <label className="flex min-h-11 cursor-pointer items-center gap-3">
                      <Checkbox
                        checked={line.included}
                        onCheckedChange={(checked) =>
                          patchLine(line.id, { included: checked === true })
                        }
                        aria-label={`Include ${line.name || "line"}`}
                      />
                      <span className="text-sm font-medium">
                        {line.included ? "Included" : "Skipped"}{" "}
                        <span className="font-normal text-muted-foreground">
                          ({line.source === "ocr" ? "from scan" : "manual"})
                        </span>
                      </span>
                    </label>
                    <div className="space-y-2">
                      <Label htmlFor={`name-${line.id}`}>Item name</Label>
                      <Input
                        id={`name-${line.id}`}
                        className="min-h-11"
                        value={line.name}
                        onChange={(event) =>
                          patchLine(line.id, { name: event.target.value })
                        }
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-2">
                        <Label htmlFor={`qty-${line.id}`}>Quantity</Label>
                        <Input
                          id={`qty-${line.id}`}
                          type="number"
                          inputMode="decimal"
                          min={0}
                          step="any"
                          className="min-h-11"
                          value={line.quantity}
                          onChange={(event) =>
                            patchLine(line.id, {
                              quantity: Number.parseFloat(event.target.value) || 0,
                            })
                          }
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor={`price-${line.id}`}>Line total</Label>
                        <Input
                          id={`price-${line.id}`}
                          type="number"
                          inputMode="decimal"
                          min={0}
                          step="0.01"
                          className="min-h-11"
                          value={line.lineTotal}
                          onChange={(event) =>
                            patchLine(line.id, {
                              lineTotal: Number.parseFloat(event.target.value) || 0,
                            })
                          }
                        />
                      </div>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      className="min-h-11 w-full text-destructive"
                      onClick={() => removeLine(line.id)}
                    >
                      <Trash2 data-icon="inline-start" />
                      Remove line
                    </Button>
                  </CardContent>
                </Card>
              </li>
            ))}
          </ul>
        )}

        {error ? (
          <p className="text-sm text-destructive leading-relaxed" role="alert">
            {error}
          </p>
        ) : null}
      </div>
    </SetupShell>
  );
}