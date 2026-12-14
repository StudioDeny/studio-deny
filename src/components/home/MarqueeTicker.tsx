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
  const durationSeconds = Math.max(6, Math.min(14, 1200 / (cfg.speed || 100)));

  return (
    <section className="relative bg-white/65 backdrop-blur-xl text-zinc-700 overflow-hidden py-2.5 sm:py-3 select-none border-y border-black/[0.07] group">
      <div className="flex overflow-hidden">
        {[0, 1, 2, 3].map((dup) => (
          <div
            key={dup}
            aria-hidden={dup > 0}
            className="flex shrink-0 items-center ticker-scroll group-hover:[animation-play-state:paused]"
            style={{ animationDuration: `${durationSeconds}s` }}
          >
            {items.map((item, i) => (
              <span key={`${dup}-${i}`} className="flex items-center shrink-0 whitespace-nowrap">
                <span className="font-sans text-[11px] sm:text-xs font-medium uppercase tracking-[0.2em] px-4 sm:px-6 text-zinc-700">
                  {item}
                </span>
                <span className="text-zinc-300 text-xs select-none" aria-hidden="true">
                  ·
                </span>
              </span>
            ))}
          </div>
        ))}
      </div>
    </section>
  );
}

