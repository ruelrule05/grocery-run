import { ScreenHeader } from "@/components/screen-header";
import { PlaceholderPanel } from "@/components/placeholder-panel";
import { Button } from "@/components/ui/button";

export default function PantryPage() {
  return (
    <>
      <ScreenHeader
        title="Pantry"
        description="Search what you keep at home, how much is left, and the last price you paid."
      />
      <main className="flex flex-1 flex-col gap-4 px-4 py-5">
        <PlaceholderPanel title="Your shelf is empty">
          <p>
            Items you confirm from receipts—or add by hand—land here with
            quantity on hand, usual buy amount, and a reorder flag. Tap an item
            later to see price history.
          </p>
        </PlaceholderPanel>
        <Button type="button" variant="outline" disabled className="w-full min-h-11">
          Scan a receipt (coming soon)
        </Button>
      </main>
    </>
  );
}