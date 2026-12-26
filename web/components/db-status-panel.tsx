import { PlaceholderPanel } from "@/components/placeholder-panel";
import type { LocalDbStatus } from "@/hooks/use-local-db";

export function DbStatusPanel({
  status,
  error,
}: {
  status: LocalDbStatus;
  error: string | null;
}) {
  if (status === "loading" || status === "idle") {
    return (
      <PlaceholderPanel title="Opening your pantry">
        <p>Loading what you keep at home from this device…</p>
      </PlaceholderPanel>
    );
  }
  if (status === "unavailable") {
    return (
      <PlaceholderPanel title="Storage not available here">
        <p>
          Grocery Run keeps data in your browser. Open this app in a tab that
          supports local storage—not a private preview without IndexedDB.
        </p>
      </PlaceholderPanel>
    );
  }
  if (status === "error") {
    return (
      <PlaceholderPanel title="Could not read your list">
        <p>{error ?? "Something went wrong opening local storage. Try refreshing."}</p>
      </PlaceholderPanel>
    );
  }
  return null;
}