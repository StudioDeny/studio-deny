import { useEffect, useState } from "react";
import { SiteLink } from "@/components/ui/SiteLink";
import { listProducts, type Product } from "@/lib/productsStore";
import { EditorialHeading } from "@/components/ui/EditorialHeading";
import { useWebsiteSectionConfig } from "@/lib/websiteSections";
import { useSectionHeading } from "@/lib/sectionHeadings";
import { ProductTile } from "./ProductTile";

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
  heading_text: "SALE",
  show_heading: true,
  explore_label: "EXPLORE SALE",
  cta_label: "EXPLORE SALE",
  cards: DEFAULT_SALE_CARDS,
};

const SALE_HREF = "/shop?onsale=1";

// Same uniform tile size as New Arrivals & Best Sellers: 4 cards visible on desktop with fixed 12px gap.
const TILE_SIZE_CLASS = "w-[260px] sm:w-[calc((100%-12px)/2)] md:w-[calc((100%-24px)/3)] lg:w-[calc((100%-36px)/4)]";

export function SaleGrid() {
  const { config: cfg, isVisible: visible } = useWebsiteSectionConfig<SaleConfig>("sale", DEFAULTS);
  const [products, setProducts] = useState<Product[]>([]);
  const sectionHeading = useSectionHeading("sale", "SALE");

  useEffect(() => {
    listProducts().then((all) => setProducts(all.filter((p) => p.isOnSale)));
  }, []);

  if (!visible || products.length === 0) return null;

  const headingText = cfg.heading_text?.trim() || sectionHeading.text || "SALE";
  const ctaLabel = cfg.cta_label?.trim() || cfg.explore_label?.trim() || "EXPLORE SALE";

  return (
    <section className="py-12 sm:py-16 border-t border-black/8 relative bg-background">
      <div className="max-w-[1680px] mx-auto px-4 sm:px-8 lg:px-14 mb-7 sm:mb-9 flex items-end justify-between gap-4">
        <div>
          <div className="text-[10px] font-medium tracking-[0.22em] uppercase text-zinc-400 mb-1.5">
            Archive Edit
          </div>
          <EditorialHeading
            className="type-h2 text-left"
            style={sectionHeading.color ? { color: sectionHeading.color } : undefined}
          >
            {headingText}
          </EditorialHeading>
        </div>
        <SiteLink
          href={SALE_HREF}
          className="text-xs font-medium tracking-[0.06em] text-zinc-700 hover:text-zinc-950 transition-colors whitespace-nowrap pb-1 border-b border-black/20 hover:border-zinc-950"
        >
          {ctaLabel} →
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
