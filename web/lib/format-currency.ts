const currencyFormatters = new Map<string, Intl.NumberFormat>();

export function formatMoney(amount: number, currency: string): string {
  let formatter = currencyFormatters.get(currency);
  if (!formatter) {
    formatter = new Intl.NumberFormat(undefined, {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    });
    currencyFormatters.set(currency, formatter);
  }
  return formatter.format(amount);
}

export function formatQuantity(value: number, unit: string): string {
  const qty =
    Number.isInteger(value) || Math.abs(value - Math.round(value)) < 0.001
      ? String(Math.round(value * 100) / 100)
      : value.toFixed(2).replace(/\.?0+$/, "");
  return unit ? `${qty} ${unit}` : qty;
}