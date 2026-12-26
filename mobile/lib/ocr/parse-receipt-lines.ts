export type ParsedReceiptLine = {
  name: string;
  quantity: number;
  lineTotal: number;
};

const SKIP_LINE =
  /\b(total|subtotal|sub\s*total|tax|vat|change|cash|card|visa|mastercard|debit|credit|amount\s*due|balance|thank|welcome|receipt|invoice|date|time|cashier|terminal|auth|approval|items?\s*sold)\b/i;

const PRICE_AT_END = /(\d{1,6}(?:[.,]\d{2})?)\s*$/;
const QTY_PREFIX = /^(\d+(?:[.,]\d+)?)\s*(?:x|×|@|\*)\s*/i;

function parseAmount(raw: string): number | null {
  const normalized = raw.trim().replace(",", ".");
  const value = Number.parseFloat(normalized);
  if (!Number.isFinite(value) || value < 0) {
    return null;
  }
  return value;
}

/** Heuristic parser for grocery receipt OCR text. */
export function parseReceiptLines(ocrText: string): ParsedReceiptLine[] {
  const results: ParsedReceiptLine[] = [];
  const seen = new Set<string>();

  for (const rawLine of ocrText.split(/\r?\n/)) {
    const line = rawLine.replace(/\s+/g, " ").trim();
    if (line.length < 3) {
      continue;
    }
    if (SKIP_LINE.test(line)) {
      continue;
    }

    const priceMatch = line.match(PRICE_AT_END);
    if (!priceMatch) {
      continue;
    }

    const lineTotal = parseAmount(priceMatch[1]);
    if (lineTotal === null || lineTotal === 0) {
      continue;
    }

    let remainder = line.slice(0, priceMatch.index).trim();
    let quantity = 1;

    const qtyMatch = remainder.match(QTY_PREFIX);
    if (qtyMatch) {
      const qty = parseAmount(qtyMatch[1]);
      if (qty !== null && qty > 0) {
        quantity = qty;
        remainder = remainder.slice(qtyMatch[0].length).trim();
      }
    }

    const name = remainder.replace(/[^\p{L}\p{N}\s'.-]/gu, " ").replace(/\s+/g, " ").trim();
    if (name.length < 2) {
      continue;
    }

    const key = `${name.toLowerCase()}|${quantity}|${lineTotal}`;
    if (seen.has(key)) {
      continue;
    }
    seen.add(key);

    results.push({ name, quantity, lineTotal });
  }

  return results;
}