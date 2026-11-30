import { motion } from "framer-motion";
import { SiteLink } from "@/components/ui/SiteLink";
import { ArrowRight } from "lucide-react";
import { EditorialHeading } from "@/components/ui/EditorialHeading";
import { useWebsiteSectionConfig } from "@/lib/websiteSections";
import { useSectionHeading } from "@/lib/sectionHeadings";
import { responsiveImage } from "@/lib/image";
import { skeletonStyle } from "@/lib/skeleton";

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
  explore_label: "EXPLORE",
  cards: DEFAULT_SALE_CARDS,
};

export function SaleGrid() {
  const { config: cfg, isVisible: visible } = useWebsiteSectionConfig<SaleConfig>("sale", DEFAULTS);
  const sectionHeading = useSectionHeading("sale", "SALE");

  if (!visible) return null;

  // Exactly 3 cards (20%, 30%, 50%)
  const cards = (cfg.cards && cfg.cards.length > 0 ? cfg.cards : DEFAULT_SALE_CARDS).slice(0, 3);
  if (cards.length === 0) return null;

  const headingText = cfg.heading_text?.trim() || sectionHeading.text || "SALE";

  return (
    <section className="py-12 sm:py-16 border-t border-black/8 relative bg-[#E2E2E4] overflow-hidden select-none">
      {/* Section Heading */}
      <div className="max-w-[1680px] mx-auto px-4 sm:px-8 lg:px-14 mb-8 sm:mb-10 flex flex-col items-center gap-6">
        <EditorialHeading
          className="type-h2"
          style={sectionHeading.color ? { color: sectionHeading.color } : undefined}
        >
          {headingText}
        </EditorialHeading>
      </div>

      {/* Exactly 3 Cards in 4:5 Portrait Frame matching Men / Women / Accessories Section */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-0 w-full">
        {cards.map((card, idx) => {
          const btnLabel = card.button_label || cfg.explore_label || "EXPLORE";
          return (
            <motion.div
              key={card.id || idx}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1], delay: idx * 0.12 }}
              viewport={{ once: true }}
              style={{ aspectRatio: "4/5" }}
              className="relative group overflow-hidden btn-fill-trigger w-full aspect-[4/5] bg-transparent flex flex-col justify-end"
            >
              {/* Whole-card link */}
              <SiteLink
                href={card.link || "/shop"}
                className="absolute inset-0 z-10"
                aria-label={`${card.title} - ${btnLabel}`}
              />

              {/* Photo / Video */}
              {card.media_type === "video" ? (
                <video
                  key={card.image_url}
                  autoPlay
                  loop
                  muted
                  playsInline
                  preload="metadata"
                  className="absolute inset-0 w-full h-full object-cover scale-[1.03] transition-transform duration-700 ease-out group-hover:scale-[1.07]"
                >
                  <source src={card.image_url} type="video/mp4" />
                </video>
              ) : (
                <img
                  {...responsiveImage(card.image_url, { maxWidth: 1920, sizes: "(min-width: 640px) 33vw, 100vw" })}
                  style={skeletonStyle}
                  alt={card.title}
                  loading="lazy"
                  decoding="async"
                  className="absolute inset-0 w-full h-full object-cover object-center scale-[1.03] transition-transform duration-700 ease-out group-hover:scale-[1.07]"
                />
              )}

              {/* Gradient Dark Overlay */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent pointer-events-none" />

              {/* Bottom Content: Display heading and sweep fill button */}
              <div className="absolute bottom-8 sm:bottom-12 left-6 sm:left-10 z-[1] pointer-events-none">
                <EditorialHeading
                  as="h3"
                  className="text-white text-[clamp(1.75rem,4vw,3rem)] text-display uppercase tracking-wider mb-4 leading-none"
                  delay={idx * 0.1}
                >
                  {card.title}
                </EditorialHeading>

                {/* White sweeps in from the left; the label wipes to black */}
                <span className="btn-fill inline-flex items-center px-6 py-2.5 border border-white text-xs tracking-[0.14em] uppercase text-mono">
                  <span className="btn-fill-bg bg-white" aria-hidden />
                  <span className="btn-fill-front inline-flex items-center gap-2 text-white">
                    {btnLabel}
                    <ArrowRight className="size-3.5 transition-transform duration-500 group-hover:translate-x-1" />
                  </span>
                  <span className="btn-fill-back inline-flex items-center gap-2 text-black" aria-hidden>
                    {btnLabel}
                    <ArrowRight className="size-3.5 transition-transform duration-500 group-hover:translate-x-1" />
                  </span>
                </span>
              </div>
            </motion.div>
          );
        })}
      </div>
    </section>
  );
}
