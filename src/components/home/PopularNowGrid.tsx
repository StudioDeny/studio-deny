import { useEffect, useRef, useState } from "react";
import { SiteLink } from "@/components/ui/SiteLink";
import { listProducts, type Product } from "@/lib/productsStore";
import { useSectionHeading } from "@/lib/sectionHeadings";
import { useWebsiteSectionConfig } from "@/lib/websiteSections";
import { ProductSetScroller } from "./ProductSetScroller";

type PopularNowItem = { slug: string; tag?: string };
type PopularNowConfig = { items: PopularNowItem[] };

const DEFAULTS: PopularNowConfig = { items: [] };
const BEST_SELLERS_HREF = "/shop";

// Coutumes-style tight 4-up desktop row (8px gap) matching NewArrivalsGrid
const TILE_SIZE_CLASS =
  "w-[250px] sm:w-[calc((100%-8px)/2)] md:w-[calc((100%-16px)/3)] lg:w-[calc((100%-24px)/4)]";

export function PopularNowGrid() {
  const { config: cfg, isVisible: visible } = useWebsiteSectionConfig<PopularNowConfig>("popular_now", DEFAULTS);
  const [products, setProducts] = useState<(Product & { tag?: string })[]>([]);
  const [loaded, setLoaded] = useState(false);
  const heading = useSectionHeading("popular_now", "Best Sellers");
  const scrollerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (cfg.items.length === 0) {
      setProducts([]);
      setLoaded(true);
      return;
    }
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
    <section className="py-6 sm:py-8 bg-white">
      <div className="px-3 sm:px-5 lg:px-6 mb-3.5 sm:mb-4 flex items-baseline justify-between gap-4">
        <h2
          className="font-body text-xl sm:text-2xl font-normal tracking-[-0.02em] text-black"
          style={heading.color ? { color: heading.color } : undefined}
        >
          {heading.text}
        </h2>

        <SiteLink
          href={BEST_SELLERS_HREF}
          className="font-body text-[10.5px] font-semibold uppercase tracking-[0.14em] text-black hover:opacity-60 transition-opacity whitespace-nowrap"
        >
          View all
        </SiteLink>
      </div>

      <ProductSetScroller
        products={products}
        loaded={loaded}
        scrollerRef={scrollerRef}
        tileSizeClass={TILE_SIZE_CLASS}
      />
    </section>
  );
}
