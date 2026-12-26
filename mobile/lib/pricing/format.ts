import type { CurrencyCode } from "@/lib/db";

export function formatUnitPrice(
  amount: number,
  currency: CurrencyCode,
  locale = "en-PH",
): string {
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatPriceDelta(
  delta: number,
  currency: CurrencyCode,
  locale = "en-PH",
): string {
  const formatted = formatUnitPrice(Math.abs(delta), currency, locale);
  return delta >= 0 ? `+${formatted}` : `−${formatted}`;
}