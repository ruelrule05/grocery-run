import { ScreenHeader } from "@/components/screen-header";
import { PantryPageClient } from "@/components/pantry/pantry-page-client";

export default function PantryPage() {
  return (
    <>
      <ScreenHeader
        title="Pantry"
        description="Search what you keep at home, how much is left, and the last price you paid."
      />
      <PantryPageClient />
    </>
  );
}