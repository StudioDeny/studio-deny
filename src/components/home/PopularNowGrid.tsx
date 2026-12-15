import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { SiteLink } from "@/components/ui/SiteLink";
import { listProducts, type Product } from "@/lib/productsStore";
import { useSectionHeading } from "@/lib/sectionHeadings";
import { EditorialHeading } from "@/components/ui/EditorialHeading";

type PopularNowItem = { slug: string; tag?: string };
type PopularNowConfig = { items: PopularNowItem[] };

const DEFAULTS: PopularNowConfig = { items: [] };

// "Explore collection" and the "View all" tile open the Best Sellers page:
// every product with "Best Seller" ticked in its product form.
const BEST_SELLERS_HREF = "/shop";

// Every bestseller tile uses this one uniform size: 4 cards visible on desktop with fixed 10px gap.
const TILE_SIZE_CLASS = "w-[260px] sm:w-[calc((100%-10px)/2)] md:w-[calc((100%-20px)/3)] lg:w-[calc((100%-30px)/4)]";

import { useWebsiteSectionConfig } from "@/lib/websiteSections";
import { ProductTile } from "./ProductTile";

export function PopularNowGrid() {
  const { config: cfg, isVisible: visible } = useWebsiteSectionConfig<PopularNowConfig>("popular_now", DEFAULTS);
  const [products, setProducts] = useState<(Product & { tag?: string })[]>([]);
  const [loaded, setLoaded] = useState(false);
  const heading = useSectionHeading("popular_now", "BEST SELLERS");
  const scrollerRef = useRef<HTMLDivElement>(null);

  const pageScroll = (dir: -1 | 1) => {
    const el = scrollerRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * (el.clientWidth + 10), behavior: "smooth" });
  };

  useEffect(() => {
    if (cfg.items.length === 0) { setProducts([]); setLoaded(true); return; }
    listProducts()
      .then((all) => {
        const bySlug = new Map(all.map((p) => [p.slug, p]));
        const withTags: (Product & { tag?: string })[] = [];
        for (const item of cfg.items) {
          const p = bySlug.get(item.slug);
          if (p) withTags.push({ ...p, tag: item.tag });
        }
        setProducts(withTags);
      })
      .finally(() => setLoaded(true));
  }, [cfg.items]);

  if (!visible || (loaded && products.length === 0)) return null;

  return (
    <section className="py-10 sm:py-14 border-t border-black/8 relative bg-background">
      <div className="px-3 sm:px-5 lg:px-6 mb-5 sm:mb-6 flex items-end justify-between gap-4">
        <div>
          <div className="text-[10px] font-medium tracking-[0.22em] uppercase text-zinc-400 mb-1">
            Most Wanted
          </div>
          <EditorialHeading
            className="font-display text-xl sm:text-2xl lg:text-[28px] font-medium tracking-[-0.025em] leading-[1.1] text-zinc-950 text-left"
            style={heading.color ? { color: heading.color } : undefined}
          >
            {heading.text}
          </EditorialHeading>
        </div>
        <div className="flex items-center gap-2.5">
          {products.length > 4 && (
            <div className="hidden md:flex items-center gap-1 mr-1">
              <button
                type="button"
                aria-label="Previous 4 products"
                onClick={() => pageScroll(-1)}
                className="size-7 rounded-full bg-white border border-black/10 flex items-center justify-center text-zinc-700 hover:bg-zinc-950 hover:text-white hover:border-zinc-950 transition-colors"
              >
                <ChevronLeft className="size-3.5" />
              </button>
              <button
                type="button"
                aria-label="Next 4 products"
                onClick={() => pageScroll(1)}
                className="size-7 rounded-full bg-white border border-black/10 flex items-center justify-center text-zinc-700 hover:bg-zinc-950 hover:text-white hover:border-zinc-950 transition-colors"
              >
                <ChevronRight className="size-3.5" />
              </button>
            </div>
          )}
          <SiteLink
            href={BEST_SELLERS_HREF}
            className="rounded-full bg-white border border-black/10 px-4 py-1.5 text-xs font-medium tracking-[0.02em] text-zinc-900 hover:bg-zinc-950 hover:text-white hover:border-zinc-950 transition-colors whitespace-nowrap"
          >
            View all →
          </SiteLink>
        </div>
      </div>

      <div className="px-3 sm:px-5 lg:px-6">
        <div
          ref={scrollerRef}
          className="flex gap-2.5 overflow-x-auto snap-x snap-mandatory scroll-smooth pb-2 no-scrollbar"
        >
          {!loaded
            ? Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className={`shrink-0 ${TILE_SIZE_CLASS} snap-start`}>
                  <div className="h-[380px] sm:h-[440px] md:h-[480px] lg:h-[540px] rounded-2xl bg-[#EFEFF1] animate-pulse" />
                  <div className="pt-3 h-10" />
                </div>
              ))
            : products.map((p) => (
                <ProductTile key={p.slug} product={p} sizeClass={`${TILE_SIZE_CLASS} snap-start`} />
              ))}
        </div>
      </div>
    </section>
  );
}
