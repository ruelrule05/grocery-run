import { ScreenHeader } from "@/components/screen-header";
import { SettingsPageClient } from "@/components/settings/settings-page-client";

export default function SettingsPage() {
  return (
    <>
      <ScreenHeader
        title="Settings"
        description="Edit store aisles, currency, backups, and optional receipt scanning—no account required."
      />
      <SettingsPageClient />
    </>
  );
}