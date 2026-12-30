import { useEffect, useRef, useState } from "react";
import { SiteLink } from "@/components/ui/SiteLink";
import { listProducts, type Product } from "@/lib/productsStore";
import { useWebsiteSectionConfig } from "@/lib/websiteSections";
import { useSectionHeading } from "@/lib/sectionHeadings";
import { ProductSetScroller } from "./ProductSetScroller";

export type SaleCard = {
  id: string;
  title: string;
  button_label?: string;
  link?: string;
  image_url: string;
  media_type?: "image" | "video";
};

export type SaleConfig = {
  heading_text?: string;
  show_heading?: boolean;
  explore_label?: string;
  cta_label?: string;
  cards?: SaleCard[];
};

export const DEFAULT_SALE_CARDS: SaleCard[] = [
  {
    id: "sale-20",
    title: "20% OFF",
    button_label: "EXPLORE",
    link: "/shop?off=20",
    image_url: "https://images.unsplash.com/photo-1509967419530-da38b4704bc6?auto=format&fit=crop&w=1200&q=80",
    media_type: "image",
  },
  {
    id: "sale-30",
    title: "30% OFF",
    button_label: "EXPLORE",
    link: "/shop?off=30",
    image_url: "https://images.unsplash.com/photo-1552374196-1ab2a1c593e8?auto=format&fit=crop&w=1200&q=80",
    media_type: "image",
  },
  {
    id: "sale-50",
    title: "50% OFF",
    button_label: "EXPLORE",
    link: "/shop?off=50",
    image_url: "https://images.unsplash.com/photo-1617137984095-74e4e5e3613f?auto=format&fit=crop&w=1200&q=80",
    media_type: "image",
  },
];

const DEFAULTS: SaleConfig = {
  heading_text: "Sale",
  show_heading: true,
  explore_label: "EXPLORE SALE",
  cta_label: "EXPLORE SALE",
  cards: DEFAULT_SALE_CARDS,
};

const SALE_HREF = "/shop?onsale=1";

// Coutumes-style tight 4-up desktop row (8px gap) matching NewArrivalsGrid
const TILE_SIZE_CLASS =
  "w-[250px] sm:w-[calc((100%-8px)/2)] md:w-[calc((100%-16px)/3)] lg:w-[calc((100%-24px)/4)]";

export function SaleGrid() {
  const { config: cfg, isVisible: visible } = useWebsiteSectionConfig<SaleConfig>("sale", DEFAULTS);
  const [products, setProducts] = useState<Product[]>([]);
  const [loaded, setLoaded] = useState(false);
  const sectionHeading = useSectionHeading("sale", "Sale");
  const scrollerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    listProducts()
      .then((all) => setProducts(all.filter((p) => p.isOnSale)))
      .finally(() => setLoaded(true));
  }, []);

  if (!visible || (loaded && products.length === 0)) return null;

  const headingText = cfg.heading_text?.trim() || sectionHeading.text || "Sale";
  const ctaLabel = cfg.cta_label?.trim() || cfg.explore_label?.trim() || "View all";

  return (
    <section className="py-6 sm:py-8 bg-white">
      <div className="px-3 sm:px-5 lg:px-6 mb-3.5 sm:mb-4 flex items-baseline justify-between gap-4">
        <h2
          className="font-body text-xl sm:text-2xl font-normal tracking-[-0.02em] text-black"
          style={sectionHeading.color ? { color: sectionHeading.color } : undefined}
        >
          {headingText}
        </h2>

        <SiteLink
          href={SALE_HREF}
          className="font-body text-[10.5px] font-semibold uppercase tracking-[0.14em] text-black hover:opacity-60 transition-opacity whitespace-nowrap"
        >
          {ctaLabel}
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
