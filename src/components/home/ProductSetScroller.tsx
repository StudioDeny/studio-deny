import type { RefObject } from "react";
import type { Product } from "@/lib/productsStore";
import { ProductTile } from "./ProductTile";

/**
 * Renders products as horizontally scrollable 2x2 sets (2 top, 2 bottom) on
 * mobile and a 4-up snap carousel on md+ viewports.
 */
export function ProductSetScroller({
  products,
  loaded,
  scrollerRef,
  tileSizeClass,
}: {
  products: Product[];
  loaded: boolean;
  scrollerRef: RefObject<HTMLDivElement | null>;
  tileSizeClass: string;
}) {
  const mobileSets: Product[][] = [];
  for (let i = 0; i < products.length; i += 4) {
    mobileSets.push(products.slice(i, i + 4));
  }

  return (
    <div className="px-3 sm:px-5 lg:px-6">
      {/* Mobile: 2 top + 2 bottom, horizontally scrollable as sets of 4 */}
      <div className="flex md:hidden gap-3 overflow-x-auto snap-x snap-mandatory scroll-smooth pb-2 no-scrollbar">
        {!loaded ? (
          <div className="w-full shrink-0 snap-start grid grid-cols-2 gap-2.5">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="w-full">
                <div className="aspect-[3/4] rounded-2xl bg-[#EFEFF1] animate-pulse" />
                <div className="pt-3 h-10" />
              </div>
            ))}
          </div>
        ) : (
          mobileSets.map((set, setIdx) => (
            <div key={setIdx} className="w-full shrink-0 snap-start grid grid-cols-2 gap-2.5">
              {set.map((p) => (
                <ProductTile key={p.slug} product={p} sizeClass="w-full" />
              ))}
            </div>
          ))
        )}
      </div>

      {/* Desktop: 4-card snap carousel */}
      <div
        ref={scrollerRef}
        className="hidden md:flex gap-2.5 overflow-x-auto snap-x snap-mandatory scroll-smooth pb-2 no-scrollbar"
      >
        {!loaded
          ? Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className={`shrink-0 ${tileSizeClass} snap-start`}>
                <div className="md:h-[480px] lg:h-[540px] rounded-2xl bg-[#EFEFF1] animate-pulse" />
                <div className="pt-3 h-10" />
              </div>
            ))
          : products.map((p) => (
              <ProductTile key={p.slug} product={p} sizeClass={`${tileSizeClass} snap-start`} />
            ))}
      </div>
    </div>
  );
}
