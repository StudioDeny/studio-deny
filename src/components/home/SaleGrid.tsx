import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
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

// Same uniform tile size as New Arrivals & Best Sellers: 4 cards visible on desktop with fixed 10px gap.
const TILE_SIZE_CLASS = "w-[260px] sm:w-[calc((100%-10px)/2)] md:w-[calc((100%-20px)/3)] lg:w-[calc((100%-30px)/4)]";

export function SaleGrid() {
  const { config: cfg, isVisible: visible } = useWebsiteSectionConfig<SaleConfig>("sale", DEFAULTS);
  const [products, setProducts] = useState<Product[]>([]);
  const [loaded, setLoaded] = useState(false);
  const sectionHeading = useSectionHeading("sale", "SALE");
  const scrollerRef = useRef<HTMLDivElement>(null);

  const pageScroll = (dir: -1 | 1) => {
    const el = scrollerRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * (el.clientWidth + 10), behavior: "smooth" });
  };

  useEffect(() => {
    listProducts()
      .then((all) => setProducts(all.filter((p) => p.isOnSale)))
      .finally(() => setLoaded(true));
  }, []);

  if (!visible || (loaded && products.length === 0)) return null;

  const headingText = cfg.heading_text?.trim() || sectionHeading.text || "SALE";
  const ctaLabel = cfg.cta_label?.trim() || cfg.explore_label?.trim() || "EXPLORE SALE";

  return (
    <section className="py-10 sm:py-14 border-t border-black/8 relative bg-background">
      <div className="px-3 sm:px-5 lg:px-6 mb-5 sm:mb-6 flex items-end justify-between gap-4">
        <div>
          <div className="text-[10px] font-medium tracking-[0.22em] uppercase text-zinc-400 mb-1">
            Archive Edit
          </div>
          <EditorialHeading
            className="font-display text-xl sm:text-2xl lg:text-[28px] font-medium tracking-[-0.025em] leading-[1.1] text-zinc-950 text-left"
            style={sectionHeading.color ? { color: sectionHeading.color } : undefined}
          >
            {headingText}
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
            href={SALE_HREF}
            className="rounded-full bg-white border border-black/10 px-4 py-1.5 text-xs font-medium tracking-[0.02em] text-zinc-900 hover:bg-zinc-950 hover:text-white hover:border-zinc-950 transition-colors whitespace-nowrap"
          >
            {ctaLabel} →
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
