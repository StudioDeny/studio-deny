import { formatINR } from "@/context/CartContext";
import { shortProductName } from "@/lib/cardLabels";
import type { Product } from "@/lib/productsStore";

/**
 * Minimal product card footer:
 * Clean light/regular title on the left and crisp price + cutoff price on the right.
 */
export function ProductCardFooter({
  product,
  className = "pt-2.5 pb-0.5",
}: {
  product: Pick<Product, "name" | "price" | "compareAt">;
  className?: string;
}) {
  const hasDiscount = Boolean(product.compareAt && product.compareAt > product.price);

  return (
    <div className={`${className} flex items-baseline justify-between gap-2.5 min-w-0`}>
      <h3
        title={product.name}
        className="text-[11.5px] sm:text-xs font-normal tracking-[-0.01em] leading-snug text-black/85 group-hover:text-black transition-colors truncate"
      >
        {shortProductName(product.name)}
      </h3>

      <div
        className="flex items-baseline gap-1 shrink-0 tabular-nums"
        style={{ fontFamily: "'Space Grotesk', sans-serif" }}
      >
        <span className="text-[11.5px] sm:text-xs font-medium tracking-[-0.01em] text-black">
          {formatINR(product.price)}
        </span>
        {hasDiscount && (
          <span className="text-[10px] font-normal text-black/45 line-through">
            {formatINR(product.compareAt!)}
          </span>
        )}
      </div>
    </div>
  );
}
