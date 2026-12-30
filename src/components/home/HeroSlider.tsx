import { useEffect, useRef, useState } from "react";
import { motion, useMotionValueEvent, useScroll, useSpring, useTransform } from "framer-motion";
import {
  ArrowsOutSimple,
  CaretLeft,
  CaretRight,
  Pause,
  Play,
  SpeakerHigh,
  SpeakerSlash,
} from "@phosphor-icons/react";
import { useIsMobile } from "@/hooks/use-mobile";
import { responsiveImage } from "@/lib/image";
import { BrandLogo } from "@/components/ui/BrandLogo";

export type HeroSlide = {
  id: string;
  media_type: "image" | "video";
  src: string;
  mobile_src?: string;
  mobile_media_type?: "image" | "video";
  title: string;
  subtitle: string;
  cta_label: string;
  cta_href: string;
  cta2_label?: string;
  cta2_href?: string;
};

function fileMediaType(src: string, saved: "image" | "video"): "image" | "video" {
  if (/\/image\/upload\/|\.(jpe?g|png|webp|gif|avif)(\?|$)/i.test(src)) return "image";
  if (/\/video\/upload\/|\.(mp4|webm|mov)(\?|$)/i.test(src)) return "video";
  return saved;
}

export function HeroSlider({ slides: data }: { slides: HeroSlide[] }) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const reelVideoRef = useRef<HTMLVideoElement>(null);
  const reelBoxRef = useRef<HTMLDivElement>(null);
  const isMobile = useIsMobile();

  const [viewport, setViewport] = useState({
    vw: typeof window !== "undefined" ? window.innerWidth : 1440,
    vh: typeof window !== "undefined" ? window.innerHeight : 900,
  });

  useEffect(() => {
    const update = () => setViewport({ vw: window.innerWidth, vh: window.innerHeight });
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  const [reelIndex, setReelIndex] = useState(data.length > 1 ? 1 : 0);
  const [showreelActive, setShowreelActive] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [isMuted, setIsMuted] = useState(true);

  const { scrollYProgress } = useScroll({
    target: wrapperRef,
    offset: ["start start", "end end"],
  });
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 122,
    damping: 24,
    mass: 0.45,
  });

  useMotionValueEvent(scrollYProgress, "change", (v) => {
    setIsExpanded(v > 0.65);
    if (v < 0.2 && showreelActive) {
      setShowreelActive(false);
      setIsMuted(true);
    }
  });

  // Pure numeric pixel values so Framer Motion interpolates smoothly without unit mismatches
  const smallScreen = viewport.vw < 768;
  const startW = smallScreen ? 148 : 248;
  const startH = smallScreen ? 92 : 152;
  const startRight = smallScreen ? 16 : 28;
  const startBottom = smallScreen ? 64 : 28;
  const startRadius = 0;

  const endW = Math.round(viewport.vw * 0.975);
  const endH = Math.round(viewport.vh * (smallScreen ? 0.78 : 0.95));
  const endRight = Math.round(viewport.vw * 0.0125);
  const endBottom = smallScreen ? Math.max(64, Math.round(viewport.vh * 0.1)) : Math.round(viewport.vh * 0.025);
  const endRadius = 8;

  const heroY = useTransform(smoothProgress, [0, 0.88], [0, -viewport.vh]);
  const scrollCueOpacity = useTransform(smoothProgress, [0, 0.14], [1, 0]);
  const editorialLogoOpacity = useTransform(smoothProgress, [0.18, 0.38, 0.72, 0.86], [0, 1, 1, 0]);
  const editorialLogoY = useTransform(smoothProgress, [0.18, 0.42], [18, 0]);

  const pipWidth = useTransform(smoothProgress, [0, 0.9], [startW, endW]);
  const pipHeight = useTransform(smoothProgress, [0, 0.9], [startH, endH]);
  const pipRight = useTransform(smoothProgress, [0, 0.9], [startRight, endRight]);
  const pipBottom = useTransform(smoothProgress, [0, 0.9], [startBottom, endBottom]);
  const pipRadius = useTransform(smoothProgress, [0, 0.72, 0.9], [startRadius, 4, endRadius]);

  const primarySlide = data[0];
  const primarySrc =
    isMobile && primarySlide.mobile_src ? primarySlide.mobile_src : primarySlide.src;
  const primaryType = fileMediaType(
    primarySrc,
    isMobile && primarySlide.mobile_src
      ? (primarySlide.mobile_media_type ?? "image")
      : primarySlide.media_type
  );

  const reelSlide = data[reelIndex % data.length];
  const reelSrc = isMobile && reelSlide.mobile_src ? reelSlide.mobile_src : reelSlide.src;
  const reelType = fileMediaType(
    reelSrc,
    isMobile && reelSlide.mobile_src
      ? (reelSlide.mobile_media_type ?? "image")
      : reelSlide.media_type
  );

  useEffect(() => {
    const vid = reelVideoRef.current;
    if (!vid) return;
    vid.muted = isMuted;
    if (isPaused) {
      vid.pause();
    } else {
      vid.play().catch(() => { });
    }
  }, [isMuted, isPaused, reelSrc]);

  const handlePlayShowreel = () => {
    if (wrapperRef.current) {
      const rect = wrapperRef.current.getBoundingClientRect();
      const targetScroll = window.scrollY + rect.bottom - window.innerHeight;
      if (window.scrollY < targetScroll - 40) {
        window.scrollTo({ top: targetScroll, behavior: "smooth" });
      }
    }
    setShowreelActive(true);
    setIsMuted(false);
    setIsPaused(false);
    if (reelVideoRef.current) {
      reelVideoRef.current.muted = false;
      reelVideoRef.current.play().catch(() => { });
    }
  };

  const handleToggleFullscreen = (e: React.MouseEvent) => {
    e.stopPropagation();
    const el = reelBoxRef.current;
    if (!el) return;
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => { });
    } else {
      el.requestFullscreen?.().catch(() => { });
    }
  };

  const cycleReel = (dir: -1 | 1, e: React.MouseEvent) => {
    e.stopPropagation();
    setReelIndex((prev) => (prev + dir + data.length) % data.length);
    setIsPaused(false);
  };

  return (
    <section
      ref={wrapperRef}
      className="relative w-full h-[195svh] md:h-[244svh] bg-white"
    >
      {/* Sticky full-viewport stage */}
      <div className="sticky top-0 h-[100svh] w-full overflow-hidden bg-white">
        {/* Editorial Logo appearing cleanly at 0° in the left white gap while scrolling */}
        <motion.div
          style={{
            opacity: editorialLogoOpacity,
            y: editorialLogoY,
          }}
          aria-hidden="true"
          className="hidden sm:flex flex-col items-start gap-2 absolute left-8 lg:left-14 bottom-12 z-[15] pointer-events-none select-none text-black"
        >
          <BrandLogo className="text-4xl lg:text-5xl xl:text-6xl" />
          <span className="text-[10.5px] font-mono uppercase tracking-[0.22em] text-black/45">
            Streetwear For The Restless
          </span>
        </motion.div>

        {/* 1. Full-Bleed Hero Media (slides up cleanly on scroll) */}
        <motion.div
          style={{ y: heroY }}
          className="dark-section absolute inset-0 z-10 overflow-hidden will-change-transform"
        >
          {primaryType === "video" ? (
            <video
              autoPlay
              loop
              muted
              playsInline
              preload="auto"
              className="w-full h-full object-cover"
            >
              <source src={primarySrc} type="video/mp4" />
            </video>
          ) : (
            <img
              {...responsiveImage(primarySrc, { maxWidth: 3840, sizes: "100vw" })}
              alt=""
              aria-hidden
              fetchPriority="high"
              className="w-full h-full object-cover"
            />
          )}

          {/* Minimal Scroll Cue */}
          <motion.div
            style={{ opacity: scrollCueOpacity }}
            aria-hidden="true"
            className="hidden sm:flex items-center gap-2.5 absolute bottom-7 left-8 lg:left-14 pointer-events-none text-white/75"
          >
            <span className="relative h-6 w-px bg-white/30 overflow-hidden">
              <motion.span
                className="absolute inset-x-0 top-0 h-3 bg-white"
                animate={{ y: ["-100%", "200%"] }}
                transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
              />
            </span>
            <span className="text-[10px] font-mono font-medium tracking-[0.22em] uppercase">
              Scroll
            </span>
          </motion.div>
        </motion.div>

        {/* 2. Expanding PiP -> Full-Width Showreel Card */}
        <motion.div
          ref={reelBoxRef}
          onClick={handlePlayShowreel}
          style={{
            width: pipWidth,
            height: pipHeight,
            right: pipRight,
            bottom: pipBottom,
            borderRadius: pipRadius,
          }}
          className="group absolute z-20 overflow-hidden bg-zinc-950 cursor-pointer will-change-[width,height,right,bottom]"
        >
          {reelType === "video" ? (
            <video
              ref={reelVideoRef}
              key={reelSrc}
              autoPlay
              loop
              muted={isMuted}
              playsInline
              preload="auto"
              className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.02]"
            >
              <source src={reelSrc} type="video/mp4" />
            </video>
          ) : (
            <img
              {...responsiveImage(reelSrc, { maxWidth: 3840, sizes: "97vw" })}
              alt="Studio Deny Showreel"
              className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.02]"
            />
          )}

          {/* Inline Glass Controls (only when expanded and active) */}
          {showreelActive && isExpanded && (
            <div
              onClick={(e) => e.stopPropagation()}
              className="absolute inset-x-3 bottom-3 sm:inset-x-5 sm:bottom-5 z-30 flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-1.5 rounded-full bg-black/55 backdrop-blur-md border border-white/20 px-2.5 py-1.5 text-white">
                <button
                  type="button"
                  aria-label={isPaused ? "Play" : "Pause"}
                  onClick={() => setIsPaused((p) => !p)}
                  className="size-7 rounded-full flex items-center justify-center hover:bg-white/15 transition-colors cursor-pointer"
                >
                  {isPaused ? <Play className="size-3.5" weight="fill" /> : <Pause className="size-3.5" weight="fill" />}
                </button>
                <button
                  type="button"
                  aria-label={isMuted ? "Unmute" : "Mute"}
                  onClick={() => setIsMuted((m) => !m)}
                  className="size-7 rounded-full flex items-center justify-center hover:bg-white/15 transition-colors cursor-pointer"
                >
                  {isMuted ? <SpeakerSlash className="size-3.5" /> : <SpeakerHigh className="size-3.5" />}
                </button>
                {data.length > 1 && (
                  <>
                    <span className="h-3.5 w-px bg-white/20 mx-0.5" />
                    <button
                      type="button"
                      aria-label="Previous reel"
                      onClick={(e) => cycleReel(-1, e)}
                      className="size-7 rounded-full flex items-center justify-center hover:bg-white/15 transition-colors cursor-pointer"
                    >
                      <CaretLeft className="size-3.5" />
                    </button>
                    <span className="text-[10px] font-mono tabular-nums px-1 text-white/85">
                      {String((reelIndex % data.length) + 1).padStart(2, "0")}/
                      {String(data.length).padStart(2, "0")}
                    </span>
                    <button
                      type="button"
                      aria-label="Next reel"
                      onClick={(e) => cycleReel(1, e)}
                      className="size-7 rounded-full flex items-center justify-center hover:bg-white/15 transition-colors cursor-pointer"
                    >
                      <CaretRight className="size-3.5" />
                    </button>
                  </>
                )}
              </div>

              <button
                type="button"
                aria-label="Toggle fullscreen"
                onClick={handleToggleFullscreen}
                className="size-9 rounded-full bg-black/55 backdrop-blur-md border border-white/20 text-white flex items-center justify-center hover:bg-black/75 transition-colors cursor-pointer"
              >
                <ArrowsOutSimple className="size-4" />
              </button>
            </div>
          )}
        </motion.div>
      </div>
    </section>
  );
}
