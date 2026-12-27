import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { SiteLink } from "@/components/ui/SiteLink";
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
    // Compositor scroll on mobile lags behind rAF transforms, causing jitter.
    if (isMobile) {
      if (parallaxRef.current) parallaxRef.current.style.transform = "";
      return;
    }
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
  }, [isMobile]);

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
      className="dark-section relative w-full overflow-hidden min-h-[460px] h-[100svh]"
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
              className="absolute inset-0 w-full h-full object-cover [filter:saturate(0.62)_contrast(1.09)_brightness(0.92)]"
            >
              <source src={mediaSrc} type="video/mp4" />
            </video>
          ) : (
            <img
              {...responsiveImage(mediaSrc, { maxWidth: 3200, sizes: "100vw" })}
              alt=""
              aria-hidden
              fetchPriority={active === 0 ? "high" : "auto"}
              className="absolute inset-0 w-full h-full object-cover [filter:saturate(0.62)_contrast(1.09)_brightness(0.92)]"
            />
          )}
        </motion.div>
      </AnimatePresence>
      </div>

      {/* Editorial campaign grading: top/bottom scrim + edge vignette + subtle film grain */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 z-[1] bg-gradient-to-b from-black/45 via-black/15 to-black/55"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 z-[1]"
        style={{
          background:
            "radial-gradient(ellipse 75% 68% at 50% 50%, rgba(0,0,0,0.18) 0%, rgba(0,0,0,0.12) 48%, rgba(0,0,0,0.44) 100%)",
        }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 z-[1] opacity-[0.06] mix-blend-overlay"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 128 128' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='g'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='1' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23g)'/%3E%3C/svg%3E\")",
          backgroundSize: "128px 128px",
        }}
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
                    className="inline-flex items-center font-mono text-[10.5px] font-medium tracking-[0.18em] uppercase text-white/90 hover:text-white transition-colors duration-200"
                  >
                    <span>{slide.cta_label}</span>
                  </SiteLink>
                )}
                {hasCta2 && (
                  <SiteLink
                    href={slide.cta2_href!}
                    className="inline-flex items-center text-[10.5px] sm:text-[11px] font-medium tracking-[0.18em] uppercase text-white/75 hover:text-white pb-0.5 border-b border-transparent hover:border-white/70 transition-all duration-200"
                  >
                    <span>{slide.cta2_label}</span>
                  </SiteLink>
                )}
              </motion.div>
            )}
          </div>
        </div>
      </div>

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
