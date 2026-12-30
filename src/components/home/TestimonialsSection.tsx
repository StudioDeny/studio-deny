import { useEffect, useState } from "react";
import { Star } from "@phosphor-icons/react";
import { supabase } from "@/lib/supabase";
import { useSectionHeading } from "@/lib/sectionHeadings";
import { useWebsiteSectionConfig } from "@/lib/websiteSections";

type TestimonialItem = { name: string; city: string; quote: string; rating: number };
const SWISS_FONT = "'Helvetica Neue', 'Inter', system-ui, sans-serif";

export function TestimonialsSection() {
  const { config: cfg, isVisible: visible } = useWebsiteSectionConfig<{ fallback_quotes?: { quote: string; name: string; city: string }[] }>("testimonials", {});
  // Admin → Testimonials first; else the quotes typed in Website Sections.
  const [reviews, setReviews] = useState<TestimonialItem[]>([]);
  const testimonials = reviews.length > 0 ? reviews : (cfg.fallback_quotes ?? []).map((q) => ({ ...q, rating: 5 }));
  const heading = useSectionHeading("testimonials", "WORN IN EVERY CITY");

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
    <section
      style={{ fontFamily: SWISS_FONT }}
      className="py-12 sm:py-16 overflow-hidden bg-white text-black border-t border-black/10"
    >
      <div className="px-4 sm:px-6 md:px-10 mb-8 sm:mb-10 flex items-baseline justify-between gap-4">
        <h2
          className="text-xl sm:text-2xl font-bold tracking-[-0.035em] uppercase whitespace-pre-line"
          style={heading.color ? { color: heading.color } : undefined}
        >
          {heading.text}
        </h2>
        <span className="font-mono text-[10px] tracking-[0.2em] uppercase text-black/45">
          {String(testimonials.length).padStart(2, "0")} REVIEWS
        </span>
      </div>

      <div className="flex overflow-hidden group py-2">
        <div
          className="flex shrink-0 items-stretch ticker-scroll group-hover:[animation-play-state:paused]"
          style={{ animationDuration: "60s" }}
        >
          {(() => {
            const MIN_PER_HALF = 6;
            const repeat = Math.max(1, Math.ceil(MIN_PER_HALF / testimonials.length));
            const half = Array.from({ length: repeat }, () => testimonials).flat();
            return [...half, ...half].map((t, idx) => (
              <div
                key={idx}
                className="shrink-0 w-[320px] sm:w-[380px] rounded-none border border-black/15 bg-white p-6 sm:p-8 flex flex-col justify-between mr-4"
              >
                <div>
                  <div className="flex gap-1 mb-5">
                    {Array.from({ length: 5 }, (_, n) => (
                      <Star
                        key={n}
                        weight={n < t.rating ? "fill" : "regular"}
                        className={`w-3.5 h-3.5 ${
                          n < t.rating ? "text-black" : "text-black/20"
                        }`}
                      />
                    ))}
                  </div>
                  <p className="text-[14px] sm:text-[15px] leading-relaxed text-black/80 font-normal tracking-[-0.01em]">
                    &ldquo;{t.quote}&rdquo;
                  </p>
                </div>
                <div className="mt-6 pt-4 border-t border-black/10 flex items-baseline justify-between gap-2">
                  <p className="text-[11px] font-semibold tracking-[0.08em] uppercase text-black">
                    {t.name}
                  </p>
                  {t.city && (
                    <p className="font-mono text-[9.5px] tracking-[0.16em] uppercase text-black/45">
                      {t.city} · VERIFIED
                    </p>
                  )}
                </div>
              </div>
            ));
          })()}
        </div>
      </div>
    </section>
  );
}
