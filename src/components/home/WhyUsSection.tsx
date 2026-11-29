import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { useSectionHeading } from "@/lib/sectionHeadings";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  type CarouselApi,
} from "@/components/ui/carousel";
import { useWebsiteSectionConfig } from "@/lib/websiteSections";

type Feature = { label: string; desc: string; video_url?: string; media_type?: "video" | "image" };
type WhyUsConfig = {
  features: Feature[];
  title_font?: "sans" | "display" | "mono";
  title_size?: "sm" | "md" | "lg";
  desc_size?: "sm" | "md";
  text_align?: "left" | "center";
};

const DEFAULTS: WhyUsConfig = { features: [] };

/** Time each card holds before the row advances on its own. */
const AUTOPLAY_MS = 3500;
/** After the visitor drags, swipes or presses an arrow, wait this long. */
const RESUME_AFTER_MS = 6000;

/**
 * "Built different": the brand's reasons, as a swipeable card carousel.
 *
 * Cards are sized so the next one always peeks in at the edge — on a phone
 * one and a bit, on a wide screen three and a bit — which is what tells
 * people the row continues. Embla (via ui/carousel) handles dragging,
 * swiping and the arrow keys; the controls underneath are square to match
 * the rest of the site rather than the wrapper's round defaults.
 *
 * Every feature the admin adds is shown. The old grid stopped at four.
 *
 * It also advances on its own every few seconds (see the autoplay effect).
 */
export function WhyUsSection() {
  const { config: cfg, isVisible: visible } = useWebsiteSectionConfig<WhyUsConfig>(
    "why_us",
    DEFAULTS,
  );
  const heading = useSectionHeading("why_us", "BUILT DIFFERENT.");

  const [api, setApi] = useState<CarouselApi>();
  const [progress, setProgress] = useState(0);
  const [snaps, setSnaps] = useState(0);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(false);

  useEffect(() => {
    if (!api) return;
    const sync = () => {
      setSnaps(api.scrollSnapList().length);
      setCanPrev(api.canScrollPrev());
      setCanNext(api.canScrollNext());
    };
    const onScroll = () => setProgress(Math.min(1, Math.max(0, api.scrollProgress())));
    sync();
    onScroll();
    api.on("select", sync).on("reInit", sync).on("scroll", onScroll).on("reInit", onScroll);
    return () => {
      api.off("select", sync).off("reInit", sync).off("scroll", onScroll).off("reInit", onScroll);
    };
  }, [api]);

  // Auto-scroll. Advances one card at a time and wraps from the end back to
  // the start. Holds while the pointer is over the row (desktop), for a few
  // seconds after any drag, swipe or arrow press so it never pulls away a
  // card someone just chose, while the section is off screen or the tab is
  // hidden, and not at all for reduced-motion users.
  const reduceMotion = useReducedMotion();
  const rowRef = useRef<HTMLDivElement>(null);
  const bleedRef = useRef<HTMLDivElement>(null);
  const inset = useRef(0);

  // Keep `inset` (see the bleed wrapper below) right as the window resizes.
  useEffect(() => {
    const measure = () => {
      const row = rowRef.current;
      const bleed = bleedRef.current;
      if (!row || !bleed) return;
      const next = Math.max(
        0,
        row.getBoundingClientRect().left - bleed.getBoundingClientRect().left,
      );
      if (Math.abs(next - inset.current) < 0.5) return;
      inset.current = next;
      api?.reInit();
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [api, visible]);
  const hovering = useRef(false);
  const heldUntil = useRef(0);
  const hold = () => (heldUntil.current = performance.now() + RESUME_AFTER_MS);

  useEffect(() => {
    // The carousel, not the whole row: from sm up it is display:none, never
    // intersects, and so never auto-advances behind the grid.
    const el = bleedRef.current;
    if (!api || !el || reduceMotion) return;

    let onScreen = false;
    const io = new IntersectionObserver(([e]) => (onScreen = e.isIntersecting), { threshold: 0.4 });
    io.observe(el);
    api.on("pointerDown", hold);

    const t = window.setInterval(() => {
      if (api.scrollSnapList().length < 2) return;
      if (!onScreen || document.hidden || hovering.current) return;
      if (performance.now() < heldUntil.current) return;
      if (api.canScrollNext()) api.scrollNext();
      else api.scrollTo(0);
    }, AUTOPLAY_MS);

    return () => {
      clearInterval(t);
      io.disconnect();
      api.off("pointerDown", hold);
    };
  }, [api, reduceMotion]);

  if (!visible || cfg.features.length === 0) return null;

  const titleFontClass =
    cfg.title_font === "display"
      ? "text-display uppercase"
      : cfg.title_font === "mono"
        ? "text-mono uppercase tracking-[0.06em]"
        : "font-medium tracking-[-0.02em]";

  const titleSizeClass =
    cfg.title_size === "sm"
      ? "text-lg sm:text-xl"
      : cfg.title_size === "lg"
        ? "text-2xl sm:text-3xl"
        : "text-xl sm:text-2xl";

  const descSizeClass = cfg.desc_size === "md" ? "text-sm sm:text-[15px]" : "text-xs sm:text-[13px]";
  const alignClass = cfg.text_align === "center" ? "text-center items-center" : "text-left items-start";

  const renderCard = (feature: Feature, idx: number) => {
    const mediaUrl = feature.video_url?.trim();
    const isImage =
      feature.media_type === "image" ||
      (mediaUrl ? /\.(png|jpe?g|webp|avif|gif)(\?|$)/i.test(mediaUrl) : false);

    return (
      <article className="group/card relative h-full min-h-[380px] sm:min-h-[440px] flex flex-col justify-between overflow-hidden rounded-2xl bg-zinc-950 text-white border border-black/10 p-6 sm:p-7">
        {/* Background Video or Image */}
        {mediaUrl ? (
          isImage ? (
            <img
              src={mediaUrl}
              alt=""
              loading="lazy"
              decoding="async"
              className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 ease-out group-hover/card:scale-105"
            />
          ) : (
            <video
              key={mediaUrl}
              autoPlay
              loop
              muted
              playsInline
              preload="metadata"
              className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 ease-out group-hover/card:scale-105"
            >
              <source src={mediaUrl} type="video/mp4" />
            </video>
          )
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-zinc-800 via-zinc-950 to-black" aria-hidden />
        )}

        {/* Dark Gradient Overlay for crisp minimal text legibility */}
        <div
          className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-black/25 transition-opacity duration-500 group-hover/card:opacity-90 pointer-events-none"
          aria-hidden
        />

        {/* Top Row: Minimal Index */}
        <div className={`relative z-10 flex ${cfg.text_align === "center" ? "justify-center" : "justify-start"}`}>
          <span className="text-mono text-[11px] tracking-[0.25em] text-white/60">
            {String(idx + 1).padStart(2, "0")}
          </span>
        </div>

        {/* Bottom Row: Minimal Typography */}
        <div className={`relative z-10 pt-16 flex flex-col ${alignClass}`}>
          <h3 className={`${titleFontClass} ${titleSizeClass} text-white leading-tight`}>
            {feature.label}
          </h3>
          <p className={`mt-2.5 ${descSizeClass} text-white/75 leading-relaxed font-normal`}>
            {feature.desc}
          </p>
        </div>
      </article>
    );
  };

  // When every card fits on screen there is nothing to scroll: hide controls.
  const scrollable = snaps > 1;

  return (
    <section className="py-16 sm:py-24 px-4 sm:px-8 lg:px-14 border-t border-black/8 bg-[#E2E2E4] overflow-hidden">
      <div className="max-w-[1680px] mx-auto">
        <div className="mb-8 sm:mb-12 text-center max-w-2xl mx-auto">
          {heading.eyebrow && (
            <div className="text-mono text-[10px] tracking-[0.28em] uppercase text-zinc-500 mb-2">
              {heading.eyebrow}
            </div>
          )}
          <h2
            className="font-medium tracking-[-0.025em] text-zinc-950 uppercase"
            style={{ fontSize: "clamp(1.75rem, 3vw, 2.5rem)", lineHeight: 1.08, ...(heading.color ? { color: heading.color } : {}) }}
          >
            {heading.text}
          </h2>
        </div>

        <motion.div
          ref={rowRef}
          onMouseEnter={() => (hovering.current = true)}
          onMouseLeave={() => (hovering.current = false)}
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          viewport={{ once: true, margin: "-80px" }}
        >
          {/* The row bleeds past the content column to both screen edges, so
              cards slide off either side instead of being cut at the column
              with an empty strip beside them. In a centred column the gap to
              each viewport edge is 50vw − 50%; the section's overflow-hidden
              stops it adding a horizontal scrollbar.

              Each card still comes to rest lined up with the heading: `align`
              offsets every snap by `inset` — the distance from the row's
              (screen-edge) start to the heading's left edge, measured rather
              than assumed. containScroll is off because containment would
              pull the first card back to the screen edge. */}
          {/* Tablet and up: adaptive grid for any number of cards. */}
          <div
            className={`hidden sm:grid gap-5 ${
              cfg.features.length === 1
                ? "sm:grid-cols-1 max-w-md mx-auto"
                : cfg.features.length === 2
                  ? "sm:grid-cols-2 max-w-4xl mx-auto"
                  : cfg.features.length === 3
                    ? "sm:grid-cols-3"
                    : "sm:grid-cols-2 lg:grid-cols-4"
            }`}
          >
            {cfg.features.map((feature, idx) => (
              <div key={idx}>{renderCard(feature, idx)}</div>
            ))}
          </div>

          {/* Phones only: the swipeable, auto-scrolling carousel. */}
          <div className="sm:hidden">
            <div
              ref={bleedRef}
              style={{ marginLeft: "calc(50% - 50vw)", marginRight: "calc(50% - 50vw)" }}
            >
              <Carousel
                setApi={setApi}
                opts={{ align: () => inset.current, containScroll: false }}
                aria-label={heading.text}
              >
                <CarouselContent className="-ml-4 sm:-ml-5">
                  {cfg.features.map((feature, idx) => (
                    <CarouselItem key={idx} className="pl-4 basis-[86%]">
                      {renderCard(feature, idx)}
                    </CarouselItem>
                  ))}
                </CarouselContent>
              </Carousel>
            </div>

            {scrollable && (
              <div className="mt-8 flex items-center gap-5 sm:gap-8">
                {/* How far through the row you are. */}
                <div className="relative h-px flex-1 bg-foreground/15 overflow-hidden" aria-hidden>
                  <div
                    className="absolute inset-y-0 left-0 w-full bg-foreground origin-left"
                    style={{ transform: `scaleX(${Math.max(0.08, progress)})` }}
                  />
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      hold();
                      api?.scrollPrev();
                    }}
                    disabled={!canPrev}
                    aria-label="Previous"
                    className="size-11 flex items-center justify-center border border-foreground/25 transition-colors hover:bg-foreground hover:text-white hover:border-foreground disabled:opacity-30 disabled:pointer-events-none"
                  >
                    <ArrowLeft className="size-4" strokeWidth={1.75} />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      hold();
                      api?.scrollNext();
                    }}
                    disabled={!canNext}
                    aria-label="Next"
                    className="size-11 flex items-center justify-center border border-foreground/25 transition-colors hover:bg-foreground hover:text-white hover:border-foreground disabled:opacity-30 disabled:pointer-events-none"
                  >
                    <ArrowRight className="size-4" strokeWidth={1.75} />
                  </button>
                </div>
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </section>
  );
}
