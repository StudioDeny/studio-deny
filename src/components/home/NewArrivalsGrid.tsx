import { useEffect, useState } from "react";
import { SiteLink } from "@/components/ui/SiteLink";
import { listProducts, type Product } from "@/lib/productsStore";
import { useSectionHeading } from "@/lib/sectionHeadings";
import { EditorialHeading } from "@/components/ui/EditorialHeading";
import { useWebsiteSectionConfig } from "@/lib/websiteSections";
import { ProductTile } from "./ProductTile";

type ArrivalsConfig = { cta_label: string };

const DEFAULTS: ArrivalsConfig = { cta_label: "" };

// The products shown here are the ones ticked "New Arrival" in the product form,
// newest first. "Explore collection" and "View All" open that filtered shop page.
const NEW_ARRIVALS_HREF = "/shop";

// Same uniform tile size as the Best Sellers section: 4 cards visible on desktop with fixed 12px gap.
const TILE_SIZE_CLASS = "w-[260px] sm:w-[calc((100%-12px)/2)] md:w-[calc((100%-24px)/3)] lg:w-[calc((100%-36px)/4)]";

export function NewArrivalsGrid() {
  const { config: cfg, isVisible: visible } = useWebsiteSectionConfig<ArrivalsConfig>("new_arrivals", DEFAULTS);
  const [products, setProducts] = useState<Product[]>([]);
  const heading = useSectionHeading("new_arrivals", "NEW ARRIVALS");

  useEffect(() => {
    listProducts().then((all) => setProducts(all.filter((p) => p.isNewArrival)));
  }, []);

  if (!visible || products.length === 0) return null;

  return (
    <section className="py-12 sm:py-16 border-t border-black/8 relative bg-background">
      <div className="max-w-[1680px] mx-auto px-4 sm:px-8 lg:px-14 mb-7 sm:mb-9 flex items-end justify-between gap-4">
        <div>
          <div className="text-[10px] font-medium tracking-[0.22em] uppercase text-zinc-400 mb-1.5">
            Latest Drop
          </div>
          <EditorialHeading
            className="type-h2 text-left"
            style={heading.color ? { color: heading.color } : undefined}
          >
            {heading.text}
          </EditorialHeading>
        </div>
        <SiteLink
          href={NEW_ARRIVALS_HREF}
          className="text-xs font-medium tracking-[0.06em] text-zinc-700 hover:text-zinc-950 transition-colors whitespace-nowrap pb-1 border-b border-black/20 hover:border-zinc-950"
        >
          {cfg.cta_label || "View all"} →
        </SiteLink>
      </div>

      <div className="flex gap-3 overflow-x-auto scroll-smooth pb-2 px-3 sm:px-5 lg:px-8 no-scrollbar">
        {products.map((p) => (
          <ProductTile key={p.slug} product={p} sizeClass={TILE_SIZE_CLASS} />
        ))}
      </div>
    </section>
  );
}
