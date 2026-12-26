"use client";

import { useLocalDb } from "@/hooks/use-local-db";
import { DbStatusPanel } from "@/components/db-status-panel";
import { PlaceholderPanel } from "@/components/placeholder-panel";
import { StoresAislesPanel } from "@/components/settings/stores-aisles-panel";

export function SettingsPageClient() {
  const { status, error } = useLocalDb();

  return (
    <main className="flex flex-1 flex-col gap-4 px-4 py-5">
      {status !== "ready" ? (
        <DbStatusPanel status={status} error={error} />
      ) : (
        <>
          <StoresAislesPanel />
          <PlaceholderPanel title="Currency & data">
            <p className="mb-2">
              Currency defaults to Philippine peso (PHP) and can be changed anytime.
              Everything stays on this device in your browser.
            </p>
            <p>
              Backup to a file—or connect Google Drive or OneDrive when
              available—will live here. Disconnected states will be labeled clearly.
            </p>
          </PlaceholderPanel>
        </>
      )}
    </main>
  );
}