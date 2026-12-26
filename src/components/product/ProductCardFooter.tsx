import { formatINR } from "@/context/CartContext";
import { shortProductName } from "@/lib/cardLabels";
import type { Product } from "@/lib/productsStore";

/**
 * Balanced single-row product card footer:
 * Anchors the title on the left and bold price + cutoff price on the right.
 */
export function ProductCardFooter({
  product,
  className = "pt-3",
}: {
  product: Pick<Product, "name" | "price" | "compareAt">;
  className?: string;
}) {
  const hasDiscount = Boolean(product.compareAt && product.compareAt > product.price);

  return (
    <div className={`${className} px-1 flex items-baseline justify-between gap-4 min-w-0`}>
      <h3
        title={product.name}
        className="text-sm sm:text-[15px] font-medium tracking-[-0.015em] leading-snug text-foreground group-hover:text-foreground/70 transition-colors truncate"
      >
        {shortProductName(product.name)}
      </h3>

      <div
        className="flex items-baseline gap-1.5 shrink-0 tabular-nums"
        style={{ fontFamily: "'Space Grotesk', sans-serif" }}
      >
        <span className="text-[13px] sm:text-sm font-bold tracking-[-0.01em] text-foreground/70">
          {formatINR(product.price)}
        </span>
        {hasDiscount && (
          <span className="text-[11px] text-muted-foreground/50 line-through">
            {formatINR(product.compareAt!)}
          </span>
        )}
      </div>
    </div>
  );
}
