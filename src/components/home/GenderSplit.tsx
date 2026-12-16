import { useEffect, useState } from "react";
import useEmblaCarousel from "embla-carousel-react";
import { motion } from "framer-motion";
import { skeletonStyle } from "@/lib/skeleton";
import { SiteLink } from "@/components/ui/SiteLink";
import { useWebsiteSectionConfig } from "@/lib/websiteSections";
import { useSectionHeading } from "@/lib/sectionHeadings";
import { EditorialHeading } from "@/components/ui/EditorialHeading";
import { responsiveImage } from "@/lib/image";
import { useIsMobile } from "@/hooks/use-mobile";

type SplitCard = {
  media_type: "image" | "video";
  src: string;
  /** Optional phone-only photo/video; falls back to src. */
  mobile_src?: string;
  mobile_media_type?: "image" | "video";
  label: string;
  cta_href: string;
};

type GenderSplitConfig = { cards: SplitCard[]; explore_label?: string };

const DEFAULTS: GenderSplitConfig = { cards: [] };

const GRID_COLS: Record<number, string> = {
  1: "sm:grid-cols-1",
  2: "sm:grid-cols-2",
  3: "sm:grid-cols-3",
  4: "sm:grid-cols-4",
};

export function GenderSplit() {
  const { config: cfg, isVisible: visible } = useWebsiteSectionConfig<GenderSplitConfig>("gender_split", DEFAULTS);
  const heading = useSectionHeading("gender_split", "SHOP BY CATEGORY");
  const isMobile = useIsMobile();
  const initialIndex = cfg.cards.length >= 3 ? 1 : 0;
  const [emblaRef, emblaApi] = useEmblaCarousel({
    loop: true,
    align: "center",
    startIndex: initialIndex,
  });
  const [selectedIndex, setSelectedIndex] = useState(initialIndex);

  useEffect(() => {
    if (!emblaApi) return;
    const onSelect = () => setSelectedIndex(emblaApi.selectedScrollSnap());
    onSelect();
    emblaApi.on("select", onSelect);
    emblaApi.on("reInit", onSelect);
    return () => {
      emblaApi.off("select", onSelect);
      emblaApi.off("reInit", onSelect);
    };
  }, [emblaApi]);

  if (!visible || cfg.cards.length === 0) return null;

  // Duplicate short lists on mobile so Embla's infinite loop always has cards peeking on both sides.
  const mobileCards = cfg.cards.length > 1 && cfg.cards.length <= 4 ? [...cfg.cards, ...cfg.cards] : cfg.cards;

  const renderCardContent = (card: SplitCard) => {
    const useMobile = isMobile && !!card.mobile_src;
    const src = useMobile ? card.mobile_src! : card.src;
    const mediaType = useMobile ? (card.mobile_media_type ?? "image") : card.media_type;

    return (
      <SiteLink href={card.cta_href} className="group block w-full" aria-label={card.label}>
        <div className="relative overflow-hidden rounded-xl aspect-[3/4] sm:aspect-auto sm:h-[58dvh] sm:min-h-[340px] sm:max-h-[600px] bg-[#EFEFF1] ring-1 ring-inset ring-black/[0.06]">
          {mediaType === "video" ? (
            <video
              key={src}
              autoPlay
              loop
              muted
              playsInline
              preload="metadata"
              className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
            >
              <source src={src} type="video/mp4" />
            </video>
          ) : (
            <img
              {...responsiveImage(src, { maxWidth: 1920, sizes: "(min-width: 640px) 33vw, 72vw" })}
              style={skeletonStyle}
              alt={card.label}
              loading="lazy"
              decoding="async"
              className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
            />
          )}
        </div>

        <div className="pt-2.5 px-0.5 flex items-baseline justify-between gap-2">
          <h3 className="text-xs sm:text-sm font-medium tracking-[-0.01em] text-zinc-950 capitalize group-hover:text-zinc-600 transition-colors">
            {card.label}
          </h3>
          <span className="text-[11px] font-medium text-zinc-500 group-hover:text-zinc-950 transition-colors">
            {cfg.explore_label ?? "Shop"}
          </span>
        </div>
      </SiteLink>
    );
  };

  return (
    <section className="bg-background py-7 sm:py-9 px-0 sm:px-5 lg:px-6 border-t border-black/8">
      <div className="px-3 sm:px-0 mb-4 sm:mb-6 flex items-end justify-between gap-4">
        <EditorialHeading
          className="font-display text-xl sm:text-2xl lg:text-[28px] font-medium tracking-[-0.025em] leading-[1.1] text-zinc-950 text-left"
          style={heading.color ? { color: heading.color } : undefined}
        >
          {heading.text}
        </EditorialHeading>
        <SiteLink
          href="/shop"
          className="text-xs font-medium tracking-[0.06em] text-zinc-700 hover:text-zinc-950 pb-0.5 border-b border-black/20 hover:border-zinc-950 transition-colors whitespace-nowrap"
        >
          Explore all
        </SiteLink>
      </div>

      {/* Mobile: infinite center-aligned Embla loop with active center card emphasis */}
      <div className="sm:hidden overflow-hidden py-1" ref={emblaRef}>
        <div className="flex items-center">
          {mobileCards.map((card, idx) => {
            const isActive = idx === selectedIndex;
            return (
              <div key={`${card.label}-${idx}`} className="flex-[0_0_68%] min-w-0 px-2">
                <div
                  className={`transition-all duration-300 ease-out origin-center ${
                    isActive ? "scale-100 opacity-100" : "scale-[0.9] opacity-75"
                  }`}
                >
                  {renderCardContent(card)}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Desktop: clean multi-column gallery grid */}
      <div className={`hidden sm:grid w-full ${GRID_COLS[cfg.cards.length] ?? "sm:grid-cols-3"} gap-4`}>
        {cfg.cards.map((card, idx) => (
          <motion.div
            key={idx}
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1], delay: idx * 0.07 }}
            viewport={{ once: true }}
          >
            {renderCardContent(card)}
          </motion.div>
        ))}
      </div>
    </section>
  );
}
