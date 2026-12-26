"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowLeft } from "lucide-react";
import { createId } from "@/lib/db/id";
import { parseReceiptLines } from "@/lib/ocr/parse-receipt-lines";
import { recognizeReceiptText } from "@/lib/ocr/run-ocr";
import {
  createEmptySetupDraft,
  readSetupDraft,
  writeSetupDraft,
  type SetupDraft,
} from "@/lib/onboarding/setup-draft";
import { ReceiptScanner } from "@/components/setup/receipt-scanner";
import { ScreenHeader } from "@/components/screen-header";
import { SetupShell } from "@/components/setup/setup-shell";
import { Button } from "@/components/ui/button";

export default function SetupScanPage() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const handleImage = async (blob: Blob) => {
    setBusy(true);
    setError(null);
    setProgress(0);

    try {
      const text = await recognizeReceiptText(blob, (update) => {
        setProgress(update.progress);
      });
      const parsed = parseReceiptLines(text);
      const base: SetupDraft = readSetupDraft() ?? createEmptySetupDraft();
      const draft: SetupDraft = {
        ...base,
        rawOcrText: text,
        lines:
          parsed.length > 0
            ? parsed.map((line) => ({
                id: createId(),
                included: true,
                name: line.name,
                quantity: line.quantity,
                lineTotal: line.lineTotal,
                source: "ocr" as const,
              }))
            : base.lines,
      };
      writeSetupDraft(draft);
      router.push("/setup/review");
    } catch {
      setError(
        "Could not read this receipt. Try a clearer photo, or add items manually on the next screen.",
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <SetupShell>
      <ScreenHeader
        title="Scan a receipt"
        description="Line items are recognized on this device. You will review every line before anything is saved."
      />
      <div className="space-y-4 px-4 py-6">
        <Button
          nativeButton={false}
          render={<Link href="/setup" />}
          variant="ghost"
          className="min-h-11 -ml-2 w-fit px-2"
        >
          <ArrowLeft data-icon="inline-start" />
          Back
        </Button>

        <ReceiptScanner onImageReady={(blob) => void handleImage(blob)} disabled={busy} />

        {busy ? (
          <p className="text-sm text-muted-foreground" role="status">
            Reading text… {Math.round(progress * 100)}%
          </p>
        ) : null}

        {error ? (
          <p className="text-sm text-destructive leading-relaxed" role="alert">
            {error}
          </p>
        ) : null}

        <Button
          nativeButton={false}
          render={<Link href="/setup/review" />}
          variant="outline"
          className="min-h-11 w-full"
        >
          Continue without scanning
        </Button>
      </div>
    </SetupShell>
  );
}