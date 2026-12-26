import { ScreenHeader } from "@/components/screen-header";
import { PlaceholderPanel } from "@/components/placeholder-panel";

export default function SettingsPage() {
  return (
    <>
      <ScreenHeader
        title="Settings"
        description="Edit store aisles, currency, backups, and optional receipt scanning—no account required."
      />
      <main className="flex flex-1 flex-col gap-4 px-4 py-5">
        <PlaceholderPanel title="Stores & aisles">
          <p>
            Name each store and label its aisles so Run can sort your list the
            way you actually walk the floor.
          </p>
        </PlaceholderPanel>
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
      </main>
    </>
  );
}