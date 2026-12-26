"use client";

import { useEffect, useState, type ReactNode } from "react";
import { ScreenHeader } from "@/components/screen-header";
import { PriceChangeIndicator } from "@/components/pricing/price-change-indicator";
import { formatPriceDelta, formatUnitPrice } from "@/lib/pricing/format";
import {
  initLocalData,
  isBrowserDbAvailable,
  items as itemsRepo,
  settings as settingsRepo,
  type CurrencyCode,
} from "@/lib/db";
import {
  buildItemNameMap,
  buildStoreNameMap,
  listFastMovingItems,
  listMostExpensiveItems,
  listRecentPriceChanges,
  type ExpensiveItemRow,
  type FastMovingRow,
  type RecentPriceChangeRow,
} from "@/lib/db/repositories/reports";

type ReportsState =
  | { status: "loading" }
  | { status: "unavailable" }
  | {
      status: "ready";
      currency: CurrencyCode;
      itemNames: Map<string, string>;
      storeNames: Map<string, string>;
      fastMoving: FastMovingRow[];
      expensive: ExpensiveItemRow[];
      priceChanges: RecentPriceChangeRow[];
    };

function ReportSection({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  const headingId = title.replace(/\s+/g, "-").toLowerCase();
  return (
    <section className="space-y-3" aria-labelledby={headingId}>
      <div>
        <h2 id={headingId} className="text-base font-semibold text-foreground">
          {title}
        </h2>
        <p className="mt-1 text-sm text-muted-foreground leading-relaxed">{description}</p>
      </div>
      {children}
    </section>
  );
}

function EmptyTripCopy({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-xl border border-dashed border-border bg-muted/40 px-4 py-5 text-sm text-muted-foreground leading-relaxed">
      {children}
    </div>
  );
}

function ReportList({ children }: { children: ReactNode }) {
  return (
    <ul className="divide-y divide-border rounded-xl border border-border bg-card">
      {children}
    </ul>
  );
}

function ReportRow({
  primary,
  secondary,
  trailing,
}: {
  primary: string;
  secondary?: string;
  trailing: ReactNode;
}) {
  return (
    <li className="flex min-h-11 items-center justify-between gap-3 px-4 py-3">
      <div className="min-w-0">
        <p className="truncate text-sm font-medium text-foreground">{primary}</p>
        {secondary ? (
          <p className="truncate text-xs text-muted-foreground">{secondary}</p>
        ) : null}
      </div>
      <div className="shrink-0 text-right text-sm">{trailing}</div>
    </li>
  );
}

export function ReportsScreen() {
  const [state, setState] = useState<ReportsState>({ status: "loading" });

  useEffect(() => {
    if (!isBrowserDbAvailable()) {
      setState({ status: "unavailable" });
      return;
    }

    let cancelled = false;

    async function load() {
      try {
        await initLocalData();
        const [allItems, appSettings, fastMoving, expensive, priceChanges, storeNames] =
          await Promise.all([
            itemsRepo.listItems(),
            settingsRepo.getSettings(),
            listFastMovingItems(),
            listMostExpensiveItems(),
            listRecentPriceChanges(),
            buildStoreNameMap(),
          ]);
        if (cancelled) {
          return;
        }
        const itemNames = await buildItemNameMap(allItems);
        setState({
          status: "ready",
          currency: appSettings.currency,
          itemNames,
          storeNames,
          fastMoving,
          expensive,
          priceChanges,
        });
      } catch {
        if (!cancelled) {
          setState({ status: "unavailable" });
        }
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <>
      <ScreenHeader
        title="Reports"
        description="See what you buy often, what costs the most, and where prices moved up or down."
      />
      <main className="flex flex-1 flex-col gap-8 px-4 py-5">
        {state.status === "loading" ? (
          <p className="text-sm text-muted-foreground">
            Tallying your last few grocery runs…
          </p>
        ) : null}

        {state.status === "unavailable" ? (
          <EmptyTripCopy>
            Reports need local storage in your browser. Open Grocery Run on this device after
            a trip to see fast movers and price changes here.
          </EmptyTripCopy>
        ) : null}

        {state.status === "ready" ? (
          <>
            <ReportSection
              title="Fast-moving items"
              description="Staples you restock often in the last three months—handy before an unplanned stop at the store."
            >
              {state.fastMoving.length === 0 ? (
                <EmptyTripCopy>
                  No repeat buys logged yet. Finish a run and save what you paid; your regulars
                  will show up here.
                </EmptyTripCopy>
              ) : (
                <ReportList>
                  {state.fastMoving.map((row) => (
                    <ReportRow
                      key={row.itemId}
                      primary={state.itemNames.get(row.itemId) ?? "Item"}
                      secondary={`${row.purchaseCount} trips in 90 days`}
                      trailing={
                        <span className="text-muted-foreground tabular-nums">
                          {row.purchaseCount}×
                        </span>
                      }
                    />
                  ))}
                </ReportList>
              )}
            </ReportSection>

            <ReportSection
              title="Most expensive items"
              description="Latest unit prices so you know what hits the cart hardest at checkout."
            >
              {state.expensive.length === 0 ? (
                <EmptyTripCopy>
                  Prices appear after you record a receipt or enter what you paid on a run. Your
                  priciest picks land here.
                </EmptyTripCopy>
              ) : (
                <ReportList>
                  {state.expensive.map((row) => (
                    <ReportRow
                      key={`${row.itemId}-${row.storeId}`}
                      primary={state.itemNames.get(row.itemId) ?? "Item"}
                      secondary={state.storeNames.get(row.storeId) ?? "Store"}
                      trailing={
                        <span className="font-medium tabular-nums text-foreground">
                          {formatUnitPrice(row.unitPrice, state.currency)}
                        </span>
                      }
                    />
                  ))}
                </ReportList>
              )}
            </ReportSection>

            <ReportSection
              title="Recent price changes"
              description="Increases and decreases use words and icons—not color alone—so trends stay clear under store lights."
            >
              {state.priceChanges.length === 0 ? (
                <EmptyTripCopy>
                  No price swings yet. When an item costs more or less than your last visit, you
                  will see it here.
                </EmptyTripCopy>
              ) : (
                <ReportList>
                  {state.priceChanges.map((row) => {
                    const delta = row.currentUnitPrice - row.previousUnitPrice;
                    const dateLabel = new Date(row.recordedAt).toLocaleDateString(undefined, {
                      month: "short",
                      day: "numeric",
                    });
                    return (
                      <ReportRow
                        key={`${row.itemId}-${row.storeId}-${row.recordedAt}`}
                        primary={state.itemNames.get(row.itemId) ?? "Item"}
                        secondary={`${state.storeNames.get(row.storeId) ?? "Store"} · ${dateLabel}`}
                        trailing={
                          <div className="flex flex-col items-end gap-1">
                            <PriceChangeIndicator
                              direction={row.direction}
                              variant="short"
                            />
                            <span className="text-xs text-muted-foreground tabular-nums">
                              {formatUnitPrice(row.previousUnitPrice, state.currency)}
                              {" → "}
                              {formatUnitPrice(row.currentUnitPrice, state.currency)}
                              {" "}
                              ({formatPriceDelta(delta, state.currency)})
                            </span>
                          </div>
                        }
                      />
                    );
                  })}
                </ReportList>
              )}
            </ReportSection>
          </>
        ) : null}
      </main>
    </>
  );
}