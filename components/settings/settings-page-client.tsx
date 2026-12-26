"use client";

import { useLocalDb } from "@/hooks/use-local-db";
import { DbStatusPanel } from "@/components/db-status-panel";
import { PlaceholderPanel } from "@/components/placeholder-panel";
import { BackupSection } from "@/components/settings/backup-section";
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
          <PlaceholderPanel title="Currency">
            <p>
              Currency defaults to Philippine peso (PHP) and can be changed anytime.
              Everything stays on this device in your browser.
            </p>
          </PlaceholderPanel>
          <BackupSection />
        </>
      )}
    </main>
  );
}