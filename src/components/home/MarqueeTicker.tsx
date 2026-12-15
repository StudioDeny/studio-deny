import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

type MarqueeConfig = { items: string[]; speed: number };
const DEFAULTS: MarqueeConfig = { items: [], speed: 120 };

import { useWebsiteSectionConfig } from "@/lib/websiteSections";

export function MarqueeTicker() {
  const { config: cfg, isVisible: visible } = useWebsiteSectionConfig<MarqueeConfig>("marquee", DEFAULTS);

  const items = (cfg.items ?? []).map((s) => s.trim()).filter(Boolean);
  if (!visible || items.length === 0) return null;

  // Fast, seamless infinite scrolling
  const durationSeconds = Math.max(10, Math.min(24, 1800 / (cfg.speed || 100)));
  const repeatCount = Math.max(2, Math.ceil(6 / items.length));
  const trackItems = Array.from({ length: repeatCount }, () => items).flat();

  return (
    <section className="relative bg-[#F2F2F4] text-zinc-700 overflow-hidden py-2.5 sm:py-3 select-none border-y border-black/[0.07] group">
      <div className="pointer-events-none absolute inset-y-0 left-0 w-10 sm:w-16 z-10 bg-gradient-to-r from-[#F2F2F4] to-transparent" />
      <div className="pointer-events-none absolute inset-y-0 right-0 w-10 sm:w-16 z-10 bg-gradient-to-l from-[#F2F2F4] to-transparent" />
      <div
        className="flex w-max items-center ticker-scroll group-hover:[animation-play-state:paused]"
        style={{ animationDuration: `${durationSeconds}s` }}
      >
        {[0, 1].map((dup) => (
          <div key={dup} aria-hidden={dup > 0} className="flex shrink-0 items-center">
            {trackItems.map((item, i) => (
              <span key={`${dup}-${i}`} className="flex items-center shrink-0 whitespace-nowrap">
                <span className="font-sans text-[11px] sm:text-xs font-medium uppercase tracking-[0.2em] px-5 sm:px-7 text-zinc-700">
                  {item}
                </span>
                <span className="w-1 h-1 rounded-full bg-zinc-400/50 shrink-0 select-none" aria-hidden="true" />
              </span>
            ))}
          </div>
        ))}
      </div>
    </section>
  );
}

