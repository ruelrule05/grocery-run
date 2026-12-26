import { ScreenHeader } from "@/components/screen-header";
import { PlaceholderPanel } from "@/components/placeholder-panel";
import { Button } from "@/components/ui/button";

export default function RunPage() {
  return (
    <>
      <ScreenHeader
        title="Run"
        description="Pick a store and walk the aisles in order. Check off what you grab and note what you paid."
      />
      <main className="flex flex-1 flex-col gap-4 px-4 py-5">
        <PlaceholderPanel title="Choose a store">
          <p>
            Your stores keep their own aisle maps, because aisle numbers change
            between locations. After setup you will pick a store here and see
            every item that needs restocking, grouped by aisle.
          </p>
        </PlaceholderPanel>
        <PlaceholderPanel title="Nothing on the list yet">
          <p className="mb-4">
            When pantry items drop to their reorder level, they show up here
            sorted for your route through the store—not alphabetically.
          </p>
          <Button type="button" disabled className="w-full min-h-11">
            Add your first store (coming soon)
          </Button>
        </PlaceholderPanel>
      </main>
    </>
  );
}