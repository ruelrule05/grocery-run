"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ListPlus, ScanLine } from "lucide-react";
import { ScreenHeader } from "@/components/screen-header";
import { SetupShell } from "@/components/setup/setup-shell";
import { Button } from "@/components/ui/button";
import {
  clearSetupDraft,
  createEmptySetupDraft,
  writeSetupDraft,
} from "@/lib/onboarding/setup-draft";
import { completeOnboarding } from "@/lib/db/repositories/settings";

export default function SetupWelcomePage() {
  const router = useRouter();

  const startManual = () => {
    clearSetupDraft();
    writeSetupDraft(createEmptySetupDraft());
    router.push("/setup/review");
  };

  const skipSetup = async () => {
    clearSetupDraft();
    await completeOnboarding();
    router.push("/run");
  };

  return (
    <SetupShell
      footer={
        <Button
          type="button"
          variant="ghost"
          className="min-h-11 w-full"
          onClick={() => void skipSetup()}
        >
          Skip for now
        </Button>
      }
    >
      <ScreenHeader
        title="Welcome to Grocery Run"
        description="Optional setup: scan a recent receipt to seed your pantry with items and prices. Everything stays on this device."
      />
      <div className="flex flex-1 flex-col gap-3 px-4 py-6">
        <Button
          nativeButton={false}
          render={<Link href="/setup/scan" />}
          className="min-h-11 h-auto w-full flex-col items-start gap-1 py-3 text-left"
        >
          <span className="flex w-full items-center gap-2 font-medium">
            <ScanLine className="size-5 shrink-0" aria-hidden />
            Scan a receipt
          </span>
          <span className="w-full text-xs font-normal text-primary-foreground/85">
            Camera or photo · on-device text recognition
          </span>
        </Button>
        <Button
          type="button"
          variant="outline"
          className="min-h-11 h-auto w-full flex-col items-start gap-1 py-3 text-left"
          onClick={startManual}
        >
          <span className="flex w-full items-center gap-2 font-medium">
            <ListPlus className="size-5 shrink-0" aria-hidden />
            Add items manually
          </span>
          <span className="w-full text-xs font-normal text-muted-foreground">
            Skip the camera and type what you bought
          </span>
        </Button>
      </div>
    </SetupShell>
  );
}