import { ScreenHeader } from "@/components/screen-header";
import { PlaceholderPanel } from "@/components/placeholder-panel";

export default function ReportsPage() {
  return (
    <>
      <ScreenHeader
        title="Reports"
        description="See what you buy often, what costs the most, and where prices moved up or down."
      />
      <main className="flex flex-1 flex-col gap-4 px-4 py-5">
        <PlaceholderPanel title="Fast-moving items">
          <p>
            Once purchases are tracked, this list highlights staples you restock
            frequently so you can spot runaway carts before checkout.
          </p>
        </PlaceholderPanel>
        <PlaceholderPanel title="Most expensive & price changes">
          <p>
            Totals and trends use words and icons—not color alone—so increases
            and decreases stay clear in bright store lighting.
          </p>
        </PlaceholderPanel>
      </main>
    </>
  );
}