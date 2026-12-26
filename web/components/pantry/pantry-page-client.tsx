"use client";

import { DEFAULT_CURRENCY } from "@/lib/db";
import { useAppSettings } from "@/hooks/use-app-settings";
import { useLocalDb } from "@/hooks/use-local-db";
import { DbStatusPanel } from "@/components/db-status-panel";
import { PantryView } from "@/components/pantry/pantry-view";

export function PantryPageClient() {
  const { status, error } = useLocalDb();
  const { settings } = useAppSettings(status);
  const currency = settings?.currency ?? DEFAULT_CURRENCY;

  return (
    <main className="flex flex-1 flex-col gap-4 px-4 py-5">
      {status !== "ready" ? (
        <DbStatusPanel status={status} error={error} />
      ) : (
        <PantryView currency={currency} />
      )}
    </main>
  );
}