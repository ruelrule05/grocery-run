import { ScreenHeader } from "@/components/screen-header";
import { RunPageClient } from "@/components/run/run-page-client";

export default function RunPage() {
  return (
    <>
      <ScreenHeader
        title="Run"
        description="Pick a store and walk the aisles in order. Check off what you grab and note what you paid."
      />
      <RunPageClient />
    </>
  );
}