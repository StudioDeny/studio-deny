import { useState } from "react";
import { motion } from "framer-motion";
import { SiteLink } from "@/components/ui/SiteLink";
import { useWebsiteSectionConfig } from "@/lib/websiteSections";
import { useSectionHeading } from "@/lib/sectionHeadings";
import { EditorialHeading } from "@/components/ui/EditorialHeading";
import { responsiveImage } from "@/lib/image";
import { skeletonStyle } from "@/lib/skeleton";
import { useIsMobile } from "@/hooks/use-mobile";

type SplitCard = {
  media_type: "image" | "video";
  src: string;
  mobile_src?: string;
  mobile_media_type?: "image" | "video";
  label: string;
  cta_href: string;
};

type GenderSplitConfig = { cards: SplitCard[]; explore_label?: string };

const DEFAULTS: GenderSplitConfig = { cards: [] };

export function GenderSplit() {
  const { config: cfg, isVisible: visible } = useWebsiteSectionConfig<GenderSplitConfig>("gender_split", DEFAULTS);
  const heading = useSectionHeading("gender_split", "Shop by category");
  const isMobile = useIsMobile();
  const [activeDesktopIdx, setActiveDesktopIdx] = useState(0);

  if (!visible || cfg.cards.length === 0) return null;

  return (
    <section className="bg-background py-6 sm:py-8 px-3 sm:px-5 lg:px-6">
      <div className="mb-4 sm:mb-5 flex items-end justify-between gap-4">
        <EditorialHeading
          className="type-h2 text-zinc-950 text-left"
          style={heading.color ? { color: heading.color } : undefined}
        >
          {heading.text}
        </EditorialHeading>

        <SiteLink
          href="/shop"
          className="font-mono text-[10.5px] font-medium uppercase tracking-[0.14em] text-zinc-500 hover:text-zinc-950 transition-colors whitespace-nowrap"
        >
          Explore all
        </SiteLink>
      </div>

      {/* Mobile: Asymmetric 1 + 2 Editorial Bento (kept) */}
      <div className="grid md:hidden grid-cols-2 gap-2.5">
        {cfg.cards.map((card, idx) => {
          const useMobile = isMobile && !!card.mobile_src;
          const src = useMobile ? card.mobile_src! : card.src;
          const mediaType = useMobile ? (card.mobile_media_type ?? "image") : card.media_type;

          return (
            <motion.div
              key={`m-${card.label}-${idx}`}
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.12 }}
              transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1], delay: idx * 0.06 }}
              className={idx === 0 ? "col-span-2 aspect-[4/3]" : "col-span-1 aspect-[4/5]"}
            >
              <SiteLink
                href={card.cta_href}
                aria-label={card.label}
                className="group relative block w-full h-full overflow-hidden rounded-xl bg-[#EFEFF1] ring-1 ring-inset ring-black/[0.06]"
              >
                {mediaType === "video" ? (
                  <video
                    key={src}
                    autoPlay
                    loop
                    muted
                    playsInline
                    preload="metadata"
                    className="absolute inset-0 w-full h-full object-cover"
                  >
                    <source src={src} type="video/mp4" />
                  </video>
                ) : (
                  <img
                    {...responsiveImage(src, { maxWidth: 1080, sizes: idx === 0 ? "100vw" : "50vw" })}
                    style={skeletonStyle}
                    alt={card.label}
                    loading={idx === 0 ? "eager" : "lazy"}
                    decoding="async"
                    className="absolute inset-0 w-full h-full object-cover object-top"
                  />
                )}
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/15 to-transparent"
                />
                <div className="absolute inset-x-0 bottom-0 p-4 flex items-end justify-between gap-2">
                  <h3 className="font-display text-lg font-medium tracking-[-0.02em] leading-none text-white capitalize">
                    {card.label}
                  </h3>
                  <span className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-white/85">
                    {cfg.explore_label ?? "Shop"}
                  </span>
                </div>
              </SiteLink>
            </motion.div>
          );
        })}
      </div>

      {/* Desktop: Interactive Expanding Editorial Panels */}
      <div className="hidden md:flex gap-3 h-[64svh] min-h-[440px] max-h-[640px]">
        {cfg.cards.map((card, idx) => {
          const isExpanded = idx === activeDesktopIdx;
          return (
            <div
              key={`d-${card.label}-${idx}`}
              onMouseEnter={() => setActiveDesktopIdx(idx)}
              className="relative overflow-hidden rounded-xl bg-[#EFEFF1] ring-1 ring-inset ring-black/[0.06] transition-[flex-grow] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
              style={{ flexGrow: isExpanded ? 1.85 : 1, flexBasis: 0 }}
            >
              <SiteLink href={card.cta_href} aria-label={card.label} className="group relative block w-full h-full">
                {card.media_type === "video" ? (
                  <video
                    key={card.src}
                    autoPlay
                    loop
                    muted
                    playsInline
                    preload="metadata"
                    className={`absolute inset-0 w-full h-full object-cover transition-all duration-700 ease-out ${isExpanded ? "scale-100 opacity-100" : "scale-[1.03] opacity-85"
                      }`}
                  >
                    <source src={card.src} type="video/mp4" />
                  </video>
                ) : (
                  <img
                    {...responsiveImage(card.src, { maxWidth: 1600, sizes: "50vw" })}
                    style={skeletonStyle}
                    alt={card.label}
                    loading={idx === 0 ? "eager" : "lazy"}
                    decoding="async"
                    className={`absolute inset-0 w-full h-full object-cover object-top transition-all duration-700 ease-out ${isExpanded ? "scale-100 opacity-100" : "scale-[1.03] opacity-85"
                      }`}
                  />
                )}

                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent"
                />

                <div className="absolute inset-x-0 bottom-0 p-6 flex items-baseline justify-between gap-3">
                  <h3 className="font-display text-2xl font-medium tracking-[-0.02em] leading-none text-white capitalize">
                    {card.label}
                  </h3>
                  <span
                    className={`font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-white transition-all duration-300 ${isExpanded ? "opacity-100 translate-y-0" : "opacity-0 translate-y-1"
                      }`}
                  >
                    {cfg.explore_label ?? "Shop"}
                  </span>
                </div>
              </SiteLink>
            </div>
          );
        })}
      </div>
    </section>
  );
}
