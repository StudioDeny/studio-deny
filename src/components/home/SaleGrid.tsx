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
    <section className="py-12 sm:py-16 border-t border-black/8 relative bg-[#E2E2E4]">
      <div className="max-w-[1680px] mx-auto px-4 sm:px-8 lg:px-14 mb-8 sm:mb-10 flex flex-col items-center gap-6">
        <EditorialHeading
          className="type-h2"
          style={sectionHeading.color ? { color: sectionHeading.color } : undefined}
        >
          {headingText}
        </EditorialHeading>
      </div>

      <div className="flex gap-3 overflow-x-auto scroll-smooth pb-2 px-3 sm:px-5 lg:px-8 no-scrollbar">
        {products.map((p) => (
          <ProductTile key={p.slug} product={p} sizeClass={TILE_SIZE_CLASS} />
        ))}
      </div>

      <div className="mt-10 sm:mt-12 flex justify-center px-4">
        <SiteLink
          href={SALE_HREF}
          className="cta cta-secondary h-12 px-8"
        >
          {ctaLabel}
        </SiteLink>
      </div>
    </section>
  );
}
