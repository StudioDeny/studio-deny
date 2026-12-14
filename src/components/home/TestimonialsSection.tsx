import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Star } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useSectionHeading } from "@/lib/sectionHeadings";
import { EditorialHeading } from "@/components/ui/EditorialHeading";

type TestimonialItem = { name: string; city: string; quote: string; rating: number };

import { useWebsiteSectionConfig } from "@/lib/websiteSections";

export function TestimonialsSection() {
  const { config: cfg, isVisible: visible } = useWebsiteSectionConfig<{ fallback_quotes?: { quote: string; name: string; city: string }[] }>("testimonials", {});
  // Admin → Testimonials first; else the quotes typed in Website Sections.
  const [reviews, setReviews] = useState<TestimonialItem[]>([]);
  const testimonials = reviews.length > 0 ? reviews : (cfg.fallback_quotes ?? []).map((q) => ({ ...q, rating: 5 }));
  const heading = useSectionHeading("testimonials", "WORN IN\nEVERY CITY");

  useEffect(() => {
    supabase
      .from("testimonials")
      .select("name, role, body, rating")
      .eq("is_active", true)
      .order("position")
      .then(({ data }) => {
        if (data && data.length > 0) {
          setReviews(data.map((t) => ({ name: t.name, city: t.role ?? "", quote: t.body, rating: t.rating })));
        }
      });
  }, []);

  if (!visible || testimonials.length === 0) return null;

  return (
    <section className="py-12 sm:py-16 border-t border-black/8 overflow-hidden bg-background">
      <div className="max-w-[1680px] mx-auto px-4 sm:px-8 lg:px-14">
        <div className="mb-7 sm:mb-9">
          <div className="text-[10px] font-medium tracking-[0.22em] uppercase text-zinc-400 mb-1.5">
            Client Notes
          </div>
          <EditorialHeading
            className="type-h2 text-left whitespace-pre-line"
            style={heading.color ? { color: heading.color } : undefined}
          >
            {heading.text}
          </EditorialHeading>
        </div>
      </div>
      <div className="flex overflow-hidden group py-4">
        <div className="flex shrink-0 items-stretch ticker-scroll group-hover:[animation-play-state:paused]" style={{ animationDuration: "60s" }}>
          {(() => {
            const MIN_PER_HALF = 6;
            const repeat = Math.max(1, Math.ceil(MIN_PER_HALF / testimonials.length));
            const half = Array.from({ length: repeat }, () => testimonials).flat();
            return [...half, ...half].map((t, idx) => (
              <div key={idx} className="shrink-0 w-[320px] sm:w-[380px] border border-black/8 bg-white/85 backdrop-blur-md p-6 sm:p-8 flex flex-col justify-between mr-5 rounded-2xl shadow-2xs">
                <div>
                  <div className="flex gap-1 mb-4">
                    {Array.from({ length: 5 }, (_, n) => (
                      <Star
                        key={n}
                        className={`w-3.5 h-3.5 ${n < t.rating
                          ? "fill-zinc-950 text-zinc-950"
                          : "fill-transparent text-zinc-300 stroke-[1.5]"
                          }`}
                      />
                    ))}
                  </div>
                  <p className="text-sm sm:text-[15px] leading-relaxed text-zinc-700 font-normal">&ldquo;{t.quote}&rdquo;</p>
                </div>
                <div className="mt-6 pt-4 border-t border-black/8">
                  <p className="text-xs font-medium tracking-[0.12em] uppercase text-mono text-zinc-950">{t.name}</p>
                  {t.city && <p className="text-[10px] tracking-[0.14em] uppercase text-zinc-400 mt-1 text-mono">{t.city} · VERIFIED BUYER</p>}
                </div>
              </div>
            ));
          })()}
        </div>
      </div>
    </section>
  );
}
