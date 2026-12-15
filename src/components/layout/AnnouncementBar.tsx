import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { SiteLink } from "@/components/ui/SiteLink";
import type { AnnouncementBar } from "@/types/database";

function isActive(bar: AnnouncementBar): boolean {
  const now = Date.now();
  if (bar.starts_at && new Date(bar.starts_at).getTime() > now) return false;
  if (bar.ends_at && new Date(bar.ends_at).getTime() < now) return false;
  return true;
}

export function AnnouncementBar() {
  // null = "haven't checked yet"; only bars set in Admin → Announcements show.
  const [bars, setBars] = useState<AnnouncementBar[] | null>(null);

  useEffect(() => {
    supabase
      .from("announcement_bars")
      .select("*")
      .eq("is_active", true)
      .order("position")
      .then(({ data }) => {
        const live = (data ?? []).filter(isActive);
        setBars(live);
      });
  }, []);

  if (!bars || bars.length === 0) return null;

  // Repeat items enough times per half-track so even 1-2 announcements
  // fill ultrawide screens seamlessly before the -50% loop reset.
  const repeatCount = Math.max(2, Math.ceil(6 / bars.length));
  const trackItems = Array.from({ length: repeatCount }, () => bars).flat();

  return (
    <div
      className="group relative h-[30px] overflow-hidden bg-zinc-950/95 backdrop-blur-md text-zinc-200 border-b border-white/[0.08] select-none"
      role="region"
      aria-label="Announcements"
    >
      {/* Subtle edge fade masks */}
      <div className="pointer-events-none absolute inset-y-0 left-0 w-10 sm:w-16 z-10 bg-gradient-to-r from-zinc-950 to-transparent" />
      <div className="pointer-events-none absolute inset-y-0 right-0 w-10 sm:w-16 z-10 bg-gradient-to-l from-zinc-950 to-transparent" />

      <div className="flex w-max h-full items-center ticker-scroll group-hover:[animation-play-state:paused]">
        {[0, 1].map((dup) => (
          <div
            key={dup}
            aria-hidden={dup === 1}
            className="flex shrink-0 items-center h-full"
          >
            {trackItems.map((bar, i) => {
              const hasCustomColor =
                bar.bg_color &&
                bar.bg_color.toLowerCase() !== "#000000" &&
                bar.bg_color.toLowerCase() !== "#0a0a0a";

              return (
                <div
                  key={`${bar.id}-${dup}-${i}`}
                  className="flex items-center shrink-0"
                >
                  <span className="inline-flex items-center gap-2.5 px-6 text-[10.5px] font-medium tracking-[0.16em] uppercase whitespace-nowrap">
                    {hasCustomColor && (
                      <span
                        className="w-1.5 h-1.5 rounded-full shrink-0"
                        style={{ backgroundColor: bar.bg_color }}
                      />
                    )}
                    {bar.cta_href ? (
                      <SiteLink
                        href={bar.cta_href}
                        className="inline-flex items-center gap-2 text-zinc-200 hover:text-white transition-colors"
                      >
                        <span>{bar.message}</span>
                        {bar.cta_label && (
                          <span className="text-white/90 underline underline-offset-4 decoration-white/30 hover:decoration-white transition-colors">
                            {bar.cta_label}
                          </span>
                        )}
                      </SiteLink>
                    ) : (
                      <span className="text-zinc-200">{bar.message}</span>
                    )}
                  </span>
                  <span
                    aria-hidden="true"
                    className="w-1 h-1 rounded-full bg-white/30 shrink-0"
                  />
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
