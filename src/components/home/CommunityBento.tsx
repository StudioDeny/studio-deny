import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { skeletonStyle } from "@/lib/skeleton";
import { motion } from "framer-motion";
import { supabase } from "@/lib/supabase";
import type { CommunityPhoto } from "@/types/database";
import { useWebsiteSectionConfig } from "@/lib/websiteSections";
import { useSectionHeading } from "@/lib/sectionHeadings";
import { EditorialHeading } from "@/components/ui/EditorialHeading";
import { responsiveImage } from "@/lib/image";
import { getCommunityProductLinks } from "@/lib/communityLinks";

type CommunityConfig = {
  heading_text?: string;
  show_heading?: boolean;
};

export function CommunityBento() {
  const [photos, setPhotos] = useState<CommunityPhoto[]>([]);
  const [productLinks, setProductLinks] = useState<Record<string, string>>({});
  const { config: cfg, isVisible: visible } = useWebsiteSectionConfig<CommunityConfig>("community", {});
  const sectionHeading = useSectionHeading("worn_by_community", "WORN BY OUR COMMUNITY");

  useEffect(() => {
    supabase
      .from("community_photos")
      .select("*")
      .eq("is_active", true)
      .order("position")
      .then(({ data }) => {
        if (data) setPhotos(data);
      });
    getCommunityProductLinks().then(setProductLinks);
  }, []);

  if (!visible || photos.length === 0) return null;

  // Heading fetched from backend (section_headings / website_sections config)
  const headingText = cfg.heading_text?.trim() || sectionHeading.text || "WORN BY OUR COMMUNITY";
  const showHeading = cfg.show_heading !== false;

  // Complete balanced rows in a 3-column 4:5 portrait grid (multiples of 3, e.g. 6 or 9)
  const displayCount = photos.length >= 3 ? Math.floor(photos.length / 3) * 3 : photos.length;
  const displayPhotos = photos.slice(0, displayCount);

  return (
    <section className="py-12 sm:py-16 border-t border-black/8 relative bg-background overflow-hidden select-none">
      {/* Section Heading from Backend */}
      {showHeading && (
        <div className="max-w-[1680px] mx-auto px-4 sm:px-8 lg:px-14 mb-7 sm:mb-9">
          <div className="text-[10px] font-medium tracking-[0.22em] uppercase text-zinc-400 mb-1.5">
            Community
          </div>
          <EditorialHeading
            className="type-h2 text-left"
            style={sectionHeading.color ? { color: sectionHeading.color } : undefined}
          >
            {headingText}
          </EditorialHeading>
        </div>
      )}

      {/* 3-Column 4:5 Portrait Grid matching Sweats Collective reference — pure photos, no CTAs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-0 w-full">
        {displayPhotos.map((photo, idx) => (
          <motion.div
            key={photo.id}
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1], delay: (idx % 3) * 0.1 }}
            viewport={{ once: true }}
            style={{ aspectRatio: "4/5" }}
            className="relative group overflow-hidden w-full aspect-[4/5] bg-transparent flex flex-col justify-end"
          >
            {productLinks[photo.id] && (
              <Link
                to="/product/$slug"
                params={{ slug: productLinks[photo.id] }}
                className="absolute inset-0 z-10"
                aria-label={photo.handle ? `Shop look by ${photo.handle}` : "View product"}
              />
            )}
            {photo.media_type === "video" ? (
              <video
                key={photo.image_url}
                autoPlay
                loop
                muted
                playsInline
                preload="metadata"
                className="absolute inset-0 w-full h-full object-cover scale-[1.03] transition-transform duration-700 ease-out group-hover:scale-[1.07]"
              >
                <source src={photo.image_url} type="video/mp4" />
              </video>
            ) : (
              <img
                {...responsiveImage(photo.image_url, {
                  maxWidth: 1920,
                  sizes: "(min-width: 640px) 33vw, 100vw",
                })}
                style={skeletonStyle}
                alt={photo.handle || "Community fit"}
                loading="lazy"
                decoding="async"
                className="absolute inset-0 w-full h-full object-cover object-center scale-[1.03] transition-transform duration-700 ease-out group-hover:scale-[1.07]"
              />
            )}
          </motion.div>
        ))}
      </div>
    </section>
  );
}
