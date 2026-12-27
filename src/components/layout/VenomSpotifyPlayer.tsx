import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { CaretDown } from "@phosphor-icons/react";
import { useVenomTheme } from "@/context/VenomThemeContext";
import { VinylDiscSvg } from "@/components/layout/FooterCD";
import { playTap } from "@/lib/sfx";

const SPOTIFY_VENOM_EMBED =
  "https://open.spotify.com/embed/track/2SL6oP2YAEQbqsrkOzRGO4?utm_source=generator&theme=0";
const SPOTIFY_LIGHT_EMBED =
  "https://open.spotify.com/embed/track/7MXVkk9YMctZqd1Srtv4MB?utm_source=generator";

/**
 * Floating draggable & interactive disc.
 * Keeps the active theme's Spotify iframe mounted so playback continues
 * uninterrupted when minimized to just the disc or scrolled into the footer.
 */
export function VenomSpotifyPlayer() {
  const { isVenom, venomHidden } = useVenomTheme();
  const [expanded, setExpanded] = useState(false);
  const [inFooter, setInFooter] = useState(false);
  const reduceMotion = useReducedMotion();
  const constraintsRef = useRef<HTMLDivElement>(null);
  const isDraggingRef = useRef(false);

  useEffect(() => {
    if (venomHidden) return;
    const onToggle = () => setExpanded((e) => !e);
    window.addEventListener("sd-toggle-spotify", onToggle);
    return () => window.removeEventListener("sd-toggle-spotify", onToggle);
  }, [venomHidden]);

  useEffect(() => {
    if (venomHidden) return;
    const footer = document.querySelector("footer");
    if (!footer || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) setInFooter(entry.isIntersecting);
      },
      { threshold: 0.08 },
    );
    io.observe(footer);
    return () => io.disconnect();
  }, [venomHidden]);

  if (venomHidden) return null;

  const showFloating = !inFooter || expanded;
  const trackTitle = isVenom ? "Venom — Eminem" : "Starboy — The Weeknd";
  const embedSrc = isVenom ? SPOTIFY_VENOM_EMBED : SPOTIFY_LIGHT_EMBED;

  return (
    <>
      {/* Viewport drag boundary */}
      <div
        ref={constraintsRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-3 sm:inset-5 bottom-20 sm:bottom-5 z-[94]"
      />

      <motion.div
        drag
        dragConstraints={constraintsRef}
        dragElastic={0.08}
        dragMomentum={false}
        onDragStart={() => {
          isDraggingRef.current = true;
        }}
        onDragEnd={() => {
          setTimeout(() => {
            isDraggingRef.current = false;
          }, 120);
        }}
        whileDrag={{ scale: 1.05 }}
        animate={{
          opacity: showFloating ? 1 : 0,
          y: showFloating ? 0 : 14,
          scale: showFloating ? 1 : 0.88,
        }}
        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
        style={{ pointerEvents: showFloating ? "auto" : "none" }}
        className="fixed bottom-20 sm:bottom-5 right-3 sm:right-5 z-[95] flex flex-col items-end gap-2 max-w-[calc(100vw-24px)] cursor-grab active:cursor-grabbing touch-none select-none"
      >
        {/* Keep Spotify iframe mounted so minimizing never stops audio */}
        <motion.div
          initial={false}
          animate={{
            opacity: expanded ? 1 : 0,
            y: expanded ? 0 : 10,
            scale: expanded ? 1 : 0.96,
          }}
          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          style={{ pointerEvents: expanded ? "auto" : "none" }}
          aria-hidden={!expanded}
          className={`absolute bottom-14 right-0 w-[290px] sm:w-[320px] rounded-2xl overflow-hidden backdrop-blur-md border shadow-[0_16px_40px_-10px_rgba(0,0,0,0.45)] transition-colors duration-300 ${
            isVenom
              ? "bg-[#0A0A0C]/95 border-white/15"
              : "bg-white/95 border-black/10"
          }`}
        >
          <div
            className={`flex items-center justify-between px-3 py-1.5 border-b ${
              isVenom ? "border-white/10" : "border-black/8"
            }`}
          >
            <span
              className={`text-[10px] font-medium tracking-[0.12em] uppercase ${
                isVenom ? "text-white/70" : "text-zinc-600"
              }`}
            >
              {trackTitle}
            </span>
            <button
              type="button"
              onClick={() => {
                if (isDraggingRef.current) return;
                playTap();
                setExpanded(false);
              }}
              aria-label="Minimize player"
              className={`p-0.5 transition-colors ${
                isVenom ? "text-white/60 hover:text-white" : "text-zinc-500 hover:text-zinc-950"
              }`}
            >
              <CaretDown className="size-3.5" weight="bold" />
            </button>
          </div>
          <iframe
            key={embedSrc}
            title={`${trackTitle} on Spotify`}
            src={embedSrc}
            width="100%"
            height="80"
            allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
            loading="lazy"
            className={`block border-0 ${isVenom ? "bg-black" : "bg-white"}`}
          />
        </motion.div>

        {/* Minimized: only the rotating disc */}
        <button
          type="button"
          onClick={() => {
            if (isDraggingRef.current) return;
            playTap();
            setExpanded((e) => !e);
          }}
          aria-label={`Toggle ${trackTitle} Spotify player`}
          title={`Click for ${trackTitle} · Drag to move`}
          className="rounded-full shadow-[0_10px_28px_-6px_rgba(0,0,0,0.45)] focus:outline-none"
        >
          <motion.div
            animate={!reduceMotion ? { rotate: 360 } : undefined}
            transition={
              !reduceMotion
                ? { repeat: Infinity, ease: "linear", duration: 6 }
                : { duration: 0.25 }
            }
            whileHover={{ scale: 1.08 }}
            whileTap={{ scale: 0.92 }}
            className="size-12"
          >
            <VinylDiscSvg isVenom={isVenom} isDarkCenter={isVenom} />
          </motion.div>
        </button>
      </motion.div>
    </>
  );
}
