import { motion } from "framer-motion";
import { ArrowUpRight } from "@phosphor-icons/react";
import { skeletonStyle } from "@/lib/skeleton";
import { SiteLink } from "@/components/ui/SiteLink";
import { useWebsiteSectionConfig } from "@/lib/websiteSections";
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
  const isMobile = useIsMobile();

  if (!visible || cfg.cards.length === 0) return null;

  return (
    <section className="bg-background py-6 sm:py-8 px-3 sm:px-5 lg:px-6">
      <div className={`w-full grid grid-cols-1 ${GRID_COLS[cfg.cards.length] ?? "sm:grid-cols-3"} gap-3 sm:gap-4`}>
        {cfg.cards.map((card, idx) => {
          const useMobile = isMobile && !!card.mobile_src;
          const src = useMobile ? card.mobile_src! : card.src;
          const mediaType = useMobile ? (card.mobile_media_type ?? "image") : card.media_type;
          return (
            <motion.div
              key={idx}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1], delay: idx * 0.08 }}
              viewport={{ once: true }}
              className="relative group overflow-hidden rounded-xl h-[56dvh] sm:h-[68dvh] min-h-[380px] max-h-[680px] bg-[#EFEFF1] ring-1 ring-inset ring-black/[0.06]"
            >
              <SiteLink href={card.cta_href} className="absolute inset-0 z-10" aria-label={card.label} />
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
                  {...responsiveImage(src, { maxWidth: 1920, sizes: "(min-width: 640px) 33vw, 100vw" })}
                  style={skeletonStyle}
                  alt={card.label}
                  loading="lazy"
                  decoding="async"
                  className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                />
              )}
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/55 via-black/10 to-transparent" />
              <div className="absolute bottom-4 sm:bottom-5 left-4 sm:left-5 right-4 sm:right-5 z-[1] flex items-center justify-between gap-3">
                <h3 className="text-white text-sm sm:text-base font-medium tracking-[-0.01em] capitalize">
                  {card.label}
                </h3>
                <span className="inline-flex items-center gap-1 rounded-full bg-white/15 backdrop-blur-md border border-white/30 px-3 h-7 text-[10px] font-medium tracking-[0.12em] uppercase text-white group-hover:bg-white group-hover:text-zinc-950 transition-all duration-300 shrink-0">
                  <span>{cfg.explore_label ?? "Explore"}</span>
                  <ArrowUpRight className="size-3 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </span>
              </div>
            </motion.div>
          );
        })}
      </div>
    </section>
  );
}
