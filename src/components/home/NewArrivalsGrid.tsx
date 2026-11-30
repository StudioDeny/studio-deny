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
    <section className="py-12 sm:py-16 border-t border-black/8 relative bg-[#E2E2E4]">
      <div className="max-w-[1680px] mx-auto px-4 sm:px-8 lg:px-14 mb-8 sm:mb-10 flex flex-col items-center gap-6">
        <EditorialHeading
          className="type-h2"
          style={heading.color ? { color: heading.color } : undefined}
        >
          {heading.text}
        </EditorialHeading>
      </div>

      <div className="flex gap-3 overflow-x-auto scroll-smooth pb-2 px-3 sm:px-5 lg:px-8 no-scrollbar">
        {products.map((p) => (
          <ProductTile key={p.slug} product={p} sizeClass={TILE_SIZE_CLASS} />
        ))}
      </div>
      <div className="mt-10 sm:mt-12 flex justify-center px-4">
        <SiteLink
          href={NEW_ARRIVALS_HREF}
          className="btn-fill relative inline-flex items-center whitespace-nowrap border border-foreground hover:border-white px-6 py-3 text-mono text-xs sm:text-sm font-bold tracking-[0.2em] uppercase text-foreground transition-colors duration-500 rounded-full"
        >
          <span className="btn-fill-bg bg-white" aria-hidden="true" />
          <span className="btn-fill-front inline-flex items-center gap-2">
            {cfg.cta_label || "EXPLORE COLLECTION"}
          </span>
          <span className="btn-fill-back inline-flex items-center gap-2 text-black" aria-hidden="true">
            {cfg.cta_label || "EXPLORE COLLECTION"}
          </span>
        </SiteLink>
      </div>

    </section>
  );
}
