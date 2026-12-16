import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight } from "@phosphor-icons/react";
import { SiteLink } from "@/components/ui/SiteLink";
import { SlideDots } from "@/components/ui/SlideDots";
import { useIsMobile } from "@/hooks/use-mobile";
import { responsiveImage } from "@/lib/image";

export type HeroSlide = {
  id: string;
  media_type: "image" | "video";
  src: string;
  mobile_src?: string;
  mobile_media_type?: "image" | "video";
  title: string; // use "\n" for line breaks
  subtitle: string;
  cta_label: string;
  cta_href: string;
  cta2_label?: string;
  cta2_href?: string;
};

// A slide saved as "video" with a photo uploaded (or the other way round)
// rendered nothing: a photo can't play in <video>. Trust the file when its
// URL says what it is (the file extension, or an older Cloudinary link's
// /image/ or /video/ path).
function fileMediaType(src: string, saved: "image" | "video"): "image" | "video" {
  if (/\/image\/upload\/|\.(jpe?g|png|webp|gif|avif)(\?|$)/i.test(src)) return "image";
  if (/\/video\/upload\/|\.(mp4|webm|mov)(\?|$)/i.test(src)) return "video";
  return saved;
}

const AUTOPLAY_MS = 6500;
const EASE = [0.16, 1, 0.3, 1] as const;

export function HeroSlider({ slides: data }: { slides: HeroSlide[] }) {
  const [active, setActive] = useState(0);
  const parallaxRef = useRef<HTMLDivElement>(null);
  const isMobile = useIsMobile();

  useEffect(() => {
    let raf = 0;
    const onScroll = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const el = parallaxRef.current;
        if (el) {
          const p = Math.min(window.scrollY * 0.25, 90);
          el.style.transform = `translate3d(0, ${p}px, 0)`;
        }
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  useEffect(() => {
    if (data.length <= 1) return;
    const t = setInterval(() => setActive((a) => (a + 1) % data.length), AUTOPLAY_MS);
    return () => clearInterval(t);
  }, [data.length]);

  const slide = data[Math.min(active, data.length - 1)];
  const mediaSrc = isMobile && slide.mobile_src ? slide.mobile_src : slide.src;
  const mediaType = fileMediaType(mediaSrc, isMobile && slide.mobile_src ? (slide.mobile_media_type ?? "image") : slide.media_type);
  const lines = slide.title.split("\n");
  const hasCta1 = !!slide.cta_label?.trim() && !!slide.cta_href;
  const hasCta2 = !!slide.cta2_label?.trim() && !!slide.cta2_href;

  return (
    <section
      className="dark-section relative w-full overflow-hidden min-h-[460px] h-[100dvh]"
    >
      {/* Media layers — no dark filter, grain or placeholder over the photos.
          The old slide stays fully visible until the new one has faded in on
          top of it, so no background shows between slides. */}
      <div ref={parallaxRef} className="absolute inset-0 will-change-transform">
      <AnimatePresence mode="sync" initial={false}>
        <motion.div
          key={slide.id}
          initial={{ opacity: 0, scale: 1.08 }}
          animate={{ opacity: 1, scale: 1, transition: { duration: 1.1, ease: EASE } }}
          exit={{ opacity: 0, transition: { duration: 0.6, delay: 1.1, ease: EASE } }}
          className="absolute inset-0"
        >
          {mediaType === "video" ? (
            <video
              autoPlay
              loop
              muted
              playsInline
              preload="metadata"
              className="absolute inset-0 w-full h-full object-cover"
            >
              <source src={mediaSrc} type="video/mp4" />
            </video>
          ) : (
            <img
              {...responsiveImage(mediaSrc, { maxWidth: 3200, sizes: "100vw" })}
              alt=""
              aria-hidden
              fetchPriority={active === 0 ? "high" : "auto"}
              className="absolute inset-0 w-full h-full object-cover"
            />
          )}
        </motion.div>
      </AnimatePresence>
      </div>

      {/* Slight black overlay for crisp contrast on bright video frames */}
      <div aria-hidden className="pointer-events-none absolute inset-0 z-[1] bg-black/30" />

      {/* A soft, wide shading where the travelling logo rests (the hero's
          centre), so white type stays legible on bright campaign photos.
          Faint and elliptical on purpose — it reads as light falloff in the
          photo, not as a dark filter over it. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 z-[1]"
        style={{ background: "radial-gradient(ellipse 46% 30% at 50% 50%, rgba(0,0,0,0.32), rgba(0,0,0,0.12) 55%, transparent 80%)" }}
      />

      {/* Text content is bottom-anchored (not vertically centered) — this keeps it
          clear of the fixed marquee+navbar stack regardless of exact bar height,
          and matches the reference layout. */}
      <div className="relative z-10 h-full flex flex-col justify-end px-4 sm:px-8 lg:px-16 pb-28 sm:pb-16">
        <div className="max-w-[1320px] mx-auto w-full">
          {/* Bottom centre on every screen. At the bottom rather than the
              middle: the travelling logo (HeroLogo) rests at the hero's centre. */}
          <div className="flex flex-col items-center text-center space-y-4 sm:space-y-6">
            <h1 className="text-[clamp(2.25rem,5vw,4rem)] leading-[1.02] tracking-[-0.03em] uppercase max-w-4xl text-display text-white">
              {slide.title.split("\n").map((line, lineIdx) => (
                <span key={`${slide.id}-line-${lineIdx}`} className="block overflow-hidden py-1">
                  {line.split(" ").map((word, wordIdx) => (
                    <motion.span
                      key={`${word}-${wordIdx}`}
                      className="inline-block mx-[0.125em]"
                      initial={{ opacity: 0, y: "120%" }}
                      animate={{ opacity: 1, y: "0%" }}
                      transition={{
                        duration: 0.8,
                        ease: [0.16, 1, 0.3, 1],
                        delay: 0.1 + (lineIdx * 4 + wordIdx) * 0.06,
                      }}
                    >
                      {word}
                    </motion.span>
                  ))}
                </span>
              ))}
            </h1>

            <motion.p
              key={`${slide.id}-sub`}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1], delay: 0.45 }}
              className="text-base sm:text-lg leading-relaxed max-w-xl text-white/80 font-normal mx-auto"
            >
              {slide.subtitle}
            </motion.p>

            {/* Both buttons are optional: one shows only with a label and a link. */}
            {(hasCta1 || hasCta2) && (
              <motion.div
                key={`${slide.id}-cta`}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.7, ease: EASE, delay: 0.6 }}
                className="flex flex-col items-center sm:flex-row gap-3 sm:gap-4 justify-center"
              >
                {hasCta1 && (
                  <SiteLink
                    href={slide.cta_href}
                    className="group inline-flex items-center gap-1.5 rounded-full bg-white/90 hover:bg-white text-zinc-950 backdrop-blur-md px-4 h-8 sm:h-9 text-[10px] sm:text-[10.5px] font-medium tracking-[0.14em] uppercase shadow-sm transition-all duration-200 hover:scale-[1.02]"
                  >
                    <span>{slide.cta_label}</span>
                    <ArrowUpRight className="size-3 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </SiteLink>
                )}
                {hasCta2 && (
                  <SiteLink
                    href={slide.cta2_href!}
                    className="group inline-flex items-center gap-1.5 rounded-full bg-white/12 hover:bg-white/22 text-white border border-white/25 backdrop-blur-md px-4 h-8 sm:h-9 text-[10px] sm:text-[10.5px] font-medium tracking-[0.14em] uppercase transition-all duration-200"
                  >
                    <span>{slide.cta2_label}</span>
                    <ArrowUpRight className="size-3 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </SiteLink>
                )}
              </motion.div>
            )}
          </div>
        </div>
      </div>

      <SlideDots
        count={data.length}
        active={active}
        onSelect={setActive}
        durationMs={AUTOPLAY_MS}
        className="absolute z-10 bottom-20 sm:bottom-8 left-1/2 -translate-x-1/2"
      />

      {/* Minimal editorial hero framing: bottom-left scroll cue + bottom-right slide index */}
      <div
        aria-hidden="true"
        className="hidden sm:flex items-center gap-2.5 absolute z-10 bottom-7 left-8 lg:left-14 pointer-events-none text-white/65"
      >
        <span className="relative h-6 w-px bg-white/25 overflow-hidden">
          <motion.span
            className="absolute inset-x-0 top-0 h-3 bg-white"
            animate={{ y: ["-100%", "200%"] }}
            transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
          />
        </span>
        <span className="text-[10px] font-medium tracking-[0.22em] uppercase">Scroll</span>
      </div>

      {data.length > 1 && (
        <div
          aria-hidden="true"
          className="hidden sm:flex items-center gap-1.5 absolute z-10 bottom-7 right-8 lg:right-14 pointer-events-none tabular-nums text-[11px] font-medium tracking-[0.18em] text-white/75"
        >
          <span className="text-white">{String(active + 1).padStart(2, "0")}</span>
          <span className="text-white/40">/</span>
          <span className="text-white/55">{String(data.length).padStart(2, "0")}</span>
        </div>
      )}
    </section>
  );
}
