import { useId, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { useVenomTheme } from "@/context/VenomThemeContext";
import { playTap } from "@/lib/sfx";

/** Reusable round SVG CD/vinyl disc (unaffected by footer border-radius: 0). */
export function VinylDiscSvg({
  isVenom,
  isDarkCenter = true,
  className = "size-full",
}: {
  isVenom: boolean;
  isDarkCenter?: boolean;
  className?: string;
}) {
  const id = useId().replace(/:/g, "");
  return (
    <svg viewBox="0 0 100 100" className={`${className} drop-shadow-sm`} aria-hidden="true">
      <defs>
        <radialGradient id={`disc-${id}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#1A1A1E" />
          <stop offset="55%" stopColor="#0D0D10" />
          <stop offset="85%" stopColor="#17171B" />
          <stop offset="100%" stopColor="#060608" />
        </radialGradient>
        <linearGradient id={`sheen-${id}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="rgba(255,255,255,0)" />
          <stop offset="44%" stopColor="rgba(255,255,255,0.28)" />
          <stop offset="52%" stopColor="rgba(210,225,255,0.38)" />
          <stop offset="60%" stopColor="rgba(255,255,255,0.12)" />
          <stop offset="100%" stopColor="rgba(255,255,255,0)" />
        </linearGradient>
      </defs>

      <circle cx="50" cy="50" r="48" fill={`url(#disc-${id})`} stroke="rgba(255,255,255,0.16)" strokeWidth="1" />
      <circle cx="50" cy="50" r="43" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="0.6" />
      <circle cx="50" cy="50" r="37" fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth="0.6" />
      <circle cx="50" cy="50" r="31" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="0.6" />
      <circle cx="50" cy="50" r="25" fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth="0.6" />
      <circle cx="50" cy="50" r="47" fill={`url(#sheen-${id})`} />

      <circle
        cx="50"
        cy="50"
        r="17"
        fill={isVenom ? "#F5F5F7" : "#E4E4E7"}
        stroke="rgba(0,0,0,0.25)"
        strokeWidth="0.8"
      />
      <text x="50" y="43" textAnchor="middle" fontSize="4.6" fontWeight="700" letterSpacing="0.8" fill="#09090B">
        {isVenom ? "VENOM" : "STARBOY"}
      </text>
      <text x="50" y="59.5" textAnchor="middle" fontSize="3.4" fontWeight="600" letterSpacing="0.6" fill="#52525B">
        {isVenom ? "EMINEM" : "WEEKND"}
      </text>

      <circle cx="50" cy="50" r="5" fill="#18181B" stroke="rgba(255,255,255,0.3)" strokeWidth="1" />
      <circle cx="50" cy="50" r="2.2" fill={isDarkCenter ? "#000000" : "#FFFFFF"} />
    </svg>
  );
}

/**
 * Large interactive rotating CD/vinyl disc anchored in the footer.
 * Scales up smoothly as the visitor scrolls into the footer.
 */
export function FooterCD({ isDarkSurface }: { isDarkSurface: boolean }) {
  const { isVenom, venomHidden } = useVenomTheme();
  const [spinning, setSpinning] = useState(true);
  const [hovered, setHovered] = useState(false);
  const reduceMotion = useReducedMotion();

  if (venomHidden) return null;

  const handleClick = () => {
    playTap();
    setSpinning((s) => !s);
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("sd-toggle-spotify"));
    }
  };

  return (
    <motion.button
      type="button"
      onClick={handleClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      initial={reduceMotion ? false : { scale: 0.65, opacity: 0.5 }}
      whileInView={{ scale: 1, opacity: 1 }}
      viewport={{ once: false, amount: 0.2 }}
      transition={{ type: "spring", stiffness: 220, damping: 20 }}
      aria-label={spinning ? "Pause footer disc" : "Spin footer disc"}
      title={isVenom ? "Click to spin / open Venom track" : "Click to spin / open Starboy track"}
      className="group inline-flex items-center gap-4 text-left select-none focus:outline-none"
    >
      <motion.div
        animate={spinning && !reduceMotion ? { rotate: 360 } : undefined}
        transition={
          spinning && !reduceMotion
            ? {
                repeat: Infinity,
                ease: "linear",
                duration: hovered ? 3.0 : 7.5,
              }
            : { duration: 0.3 }
        }
        whileHover={{ scale: 1.07 }}
        whileTap={{ scale: 0.94 }}
        className="relative size-20 sm:size-24 shrink-0"
      >
        <VinylDiscSvg isVenom={isVenom} isDarkCenter={isDarkSurface} />
      </motion.div>

      <div className="flex flex-col leading-tight">
        <span
          className={`text-[11px] font-semibold tracking-[0.16em] uppercase transition-colors duration-300 ${
            isDarkSurface ? "text-zinc-200 group-hover:text-white" : "!text-zinc-900 group-hover:!text-black"
          }`}
        >
          {isVenom ? "Venom — Eminem" : "Starboy — The Weeknd"}
        </span>
        <span
          className={`mt-1 text-[10px] tracking-[0.08em] uppercase transition-colors duration-300 ${
            isDarkSurface ? "text-zinc-400" : "text-zinc-500"
          }`}
        >
          {spinning ? (hovered ? "Boosted · Click to pause" : "Spinning · Click to pause") : "Paused · Click to spin"}
        </span>
      </div>
    </motion.button>
  );
}
