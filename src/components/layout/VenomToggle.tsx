import { useId, useRef, useState } from "react";
import { motion } from "framer-motion";
import { SpeakerHigh, SpeakerSlash } from "@phosphor-icons/react";
import { useVenomTheme } from "@/context/VenomThemeContext";
import { isVenomMuted, setVenomMuted } from "@/lib/venomAudio";

/** Solid Venom mask silhouette with cut-out jagged eyes & double-row teeth matching reference. */
function SymbioteIcon({ active }: { active: boolean }) {
  const maskId = useId();
  return (
    <motion.svg
      viewBox="0 0 24 24"
      className="size-[19px]"
      aria-hidden="true"
      animate={active ? { scale: [1, 1.09, 0.97, 1] } : { scale: 1 }}
      transition={active ? { duration: 3.4, repeat: Infinity, ease: "easeInOut" } : undefined}
    >
      <defs>
        <mask id={maskId}>
          <rect width="24" height="24" fill="white" />
          {/* Left jagged curved Venom eye cutout */}
          <path
            d="M8.1 3.7C5.9 5.5 5.6 9.3 6.3 10.6c1.1 1.4 2.8 1.9 4.2 1.8-.3-1.1-.8-2.3-1.4-3.3l.3.9c-.6-1.1-1-2.5-.8-3.8l-.6 1c-.4-1-.3-2.3.1-3.5Z"
            fill="black"
          />
          {/* Right jagged curved Venom eye cutout */}
          <path
            d="M15.9 3.7c2.2 1.8 2.5 5.6 1.8 6.9-1.1 1.4-2.8 1.9-4.2 1.8.3-1.1.8-2.3 1.4-3.3l-.3.9c.6-1.1 1-2.5.8-3.8l.6 1c.4-1 .3-2.3-.1-3.5Z"
            fill="black"
          />
          {/* Upper diamond teeth row */}
          <g fill="black">
            <polygon points="6.2,12.2 6.8,13.6 6.4,14.5 5.9,13.4" />
            <polygon points="7.4,13.0 8.1,14.6 7.6,15.6 7.0,14.3" />
            <polygon points="8.9,13.6 9.7,15.4 9.1,16.5 8.4,15.0" />
            <polygon points="10.7,14.0 11.4,15.8 10.7,16.9 10.1,15.4" />
            <polygon points="13.3,14.0 13.9,15.4 13.3,16.9 12.6,15.8" />
            <polygon points="15.1,13.6 15.6,15.0 14.9,16.5 14.3,15.4" />
            <polygon points="16.6,13.0 17.0,14.3 16.4,15.6 15.9,14.6" />
            <polygon points="17.8,12.2 18.1,13.4 17.6,14.5 17.2,13.6" />
          </g>
          {/* Lower diamond teeth row */}
          <g fill="black">
            <polygon points="7.8,17.0 8.3,18.2 7.8,19.2 7.4,18.1" />
            <polygon points="9.1,17.6 9.7,19.0 9.1,20.1 8.6,18.8" />
            <polygon points="10.5,18.0 11.1,19.5 10.5,20.7 10.0,19.4" />
            <polygon points="12.0,18.2 12.6,19.7 12.0,21.0 11.4,19.7" />
            <polygon points="13.5,18.0 14.0,19.4 13.5,20.7 12.9,19.5" />
            <polygon points="14.9,17.6 15.4,18.8 14.9,20.1 14.3,19.0" />
            <polygon points="16.2,17.0 16.6,18.1 16.2,19.2 15.7,18.2" />
          </g>
        </mask>
      </defs>

      {/* Solid Venom head silhouette */}
      <path
        d="M12 1.4C6.9 1.4 4.3 5.2 4.3 10.2c0 4.6 3.5 12.4 7.7 12.4s7.7-7.8 7.7-12.4C19.7 5.2 17.1 1.4 12 1.4Z"
        fill="currentColor"
        mask={`url(#${maskId})`}
      />
    </motion.svg>
  );
}

export function VenomToggle({ className = "" }: { className?: string }) {
  const { isVenom, toggleVenom } = useVenomTheme();
  const [muted, setMuted] = useState(() => isVenomMuted());
  const btnRef = useRef<HTMLButtonElement>(null);

  const toggleMute = () => {
    const next = !muted;
    setVenomMuted(next);
    setMuted(next);
  };

  return (
    <div className={`inline-flex items-center gap-0.5 ${className}`}>
      <motion.button
        ref={btnRef}
        type="button"
        onClick={() => toggleVenom(btnRef.current)}
        whileHover={{ scale: 1.14, rotate: isVenom ? -12 : 12 }}
        whileTap={{ scale: 0.88 }}
        aria-label={isVenom ? "Peel away Venom symbiote" : "Unleash Venom symbiote"}
        title={isVenom ? "Peel away Venom" : "Venom takeover"}
        className="relative flex items-center justify-center size-8 hover:opacity-75 transition-opacity"
      >
        <SymbioteIcon active={isVenom} />
      </motion.button>

      {isVenom && (
        <button
          type="button"
          onClick={toggleMute}
          aria-label={muted ? "Unmute Venom sound" : "Mute Venom sound"}
          title={muted ? "Unmute sound" : "Mute sound"}
          className="flex items-center justify-center size-7 opacity-60 hover:opacity-100 transition-opacity"
        >
          {muted ? <SpeakerSlash className="size-3.5" /> : <SpeakerHigh className="size-3.5" />}
        </button>
      )}
    </div>
  );
}
