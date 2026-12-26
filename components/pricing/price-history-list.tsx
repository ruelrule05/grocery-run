"use client";

import type { CurrencyCode } from "@/lib/db";
import type { ItemPriceHistoryPoint } from "@/lib/db/repositories/reports";
import { formatUnitPrice } from "@/lib/pricing/format";
import { PriceChangeIndicator } from "@/components/pricing/price-change-indicator";

type PriceHistoryListProps = {
  points: ItemPriceHistoryPoint[];
  currency: CurrencyCode;
  storeNames: Map<string, string>;
  emptyMessage?: string;
};

export function PriceHistoryList({
  points,
  currency,
  storeNames,
  emptyMessage = "No checkout prices saved yet. Scan or enter a receipt after your next trip.",
}: PriceHistoryListProps) {
  if (points.length === 0) {
    return (
      <p className="text-sm text-muted-foreground leading-relaxed">{emptyMessage}</p>
    );
  }

  return (
    <ul className="divide-y divide-border rounded-xl border border-border bg-card">
      {points.map(({ record, direction, previousUnitPrice }) => {
        const storeLabel = storeNames.get(record.storeId) ?? "Store";
        const dateLabel = new Date(record.recordedAt).toLocaleDateString(undefined, {
          month: "short",
          day: "numeric",
          year: "numeric",
        });

        return (
          <li key={record.id} className="flex flex-col gap-2 px-4 py-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-medium text-foreground">
                  {formatUnitPrice(record.unitPrice, currency)}
                  <span className="font-normal text-muted-foreground">
                    {" "}
                    per {record.quantity > 1 ? `${record.quantity} units` : "unit"}
                  </span>
                </p>
                <p className="text-xs text-muted-foreground">
                  {dateLabel} · {storeLabel}
                </p>
              </div>
              <PriceChangeIndicator direction={direction} variant="full" />
            </div>
            {previousUnitPrice !== null && direction !== "unchanged" ? (
              <p className="text-xs text-muted-foreground">
                Was {formatUnitPrice(previousUnitPrice, currency)} last time at this store.
              </p>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}