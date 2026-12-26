export type PriceChangeDirection = "up" | "down" | "unchanged";

const PRICE_EPSILON = 0.005;

export function compareUnitPrices(
  previous: number,
  current: number,
): PriceChangeDirection {
  const diff = current - previous;
  if (Math.abs(diff) < PRICE_EPSILON) {
    return "unchanged";
  }
  return diff > 0 ? "up" : "down";
}

export function priceChangeLabel(direction: PriceChangeDirection): string {
  switch (direction) {
    case "up":
      return "Price went up";
    case "down":
      return "Price went down";
    case "unchanged":
      return "Same price";
  }
}

export function priceChangeShortLabel(direction: Exclude<PriceChangeDirection, "unchanged">): string {
  return direction === "up" ? "Up" : "Down";
}