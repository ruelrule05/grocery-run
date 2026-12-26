import { ArrowDown, ArrowUp, Minus } from "lucide-react";
import {
  priceChangeLabel,
  priceChangeShortLabel,
  type PriceChangeDirection,
} from "@/lib/pricing/price-change";
import { cn } from "@/lib/utils";

type PriceChangeIndicatorProps = {
  direction: PriceChangeDirection;
  /** Verbose labels for history rows; short labels for compact report rows. */
  variant?: "full" | "short";
  className?: string;
};

export function PriceChangeIndicator({
  direction,
  variant = "full",
  className,
}: PriceChangeIndicatorProps) {
  const label =
    variant === "full"
      ? priceChangeLabel(direction)
      : direction === "unchanged"
        ? "Same"
        : priceChangeShortLabel(direction);

  const Icon =
    direction === "up" ? ArrowUp : direction === "down" ? ArrowDown : Minus;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 text-sm font-medium text-foreground",
        className,
      )}
    >
      <Icon className="size-4 shrink-0" aria-hidden />
      <span>{label}</span>
    </span>
  );
}