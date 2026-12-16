import { useEffect, useState, useRef } from "react";
import { skeletonStyle } from "@/lib/skeleton";
import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";
import { Link } from "@tanstack/react-router";
import { SiteLink } from "@/components/ui/SiteLink";
import {
 Truck, RotateCcw, ShieldCheck, Gift, Star, Sparkles, Heart, Award,
 Package, Zap, Clock, CheckCircle, type LucideIcon,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import { responsiveImage, thumbImage } from "@/lib/image";

type Benefit = { icon: string; label: string; desc: string };
type DenySpaceConfig = {
  logo_url: string;
  logo_type?: "image" | "video";
  description: string;
  benefits: Benefit[];
  cta_label: string;
  cta_href: string;
  bg_color?: string;
  text_color?: string;
  bg_media_url?: string;
  bg_media_type?: "image" | "video";
};

const ICON_MAP: Record<string, LucideIcon> = {
  Truck, RotateCcw, ShieldCheck, Gift, Star, Sparkles, Heart, Award,
  Package, Zap, Clock, CheckCircle,
};

const DEFAULTS: DenySpaceConfig = { logo_url: "", description: "", benefits: [], cta_label: "", cta_href: "" };

function PlayableDenyLogo({
  logoUrl,
  logoType,
}: {
  logoUrl: string;
  logoType?: "image" | "video";
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const dragX = useMotionValue(0);
  const dragY = useMotionValue(0);

  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const isHovered = useMotionValue(0);

  const springConfig = { damping: 24, stiffness: 190, mass: 0.5 };

  const hoverRotateX = useSpring(useTransform(mouseY, [-0.5, 0.5], [14, -14]), springConfig);
  const hoverRotateY = useSpring(useTransform(mouseX, [-0.5, 0.5], [-14, 14]), springConfig);
  const hoverTranslateX = useSpring(useTransform(mouseX, [-0.5, 0.5], [-12, 12]), springConfig);
  const hoverTranslateY = useSpring(useTransform(mouseY, [-0.5, 0.5], [-12, 12]), springConfig);

  const dragRotateZ = useTransform(dragX, [-250, 250], [-25, 25]);
  const dragRotateX = useTransform(dragY, [-180, 180], [18, -18]);

  const [isDragging, setIsDragging] = useState(false);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!containerRef.current || isDragging) return;
    const rect = containerRef.current.getBoundingClientRect();
    const xPct = (e.clientX - rect.left) / rect.width - 0.5;
    const yPct = (e.clientY - rect.top) / rect.height - 0.5;

    mouseX.set(xPct);
    mouseY.set(yPct);
  };

  const handleMouseEnter = () => {
    isHovered.set(1);
  };

  const handleMouseLeave = () => {
    mouseX.set(0);
    mouseY.set(0);
    isHovered.set(0);
  };

  return (
    <div
      ref={containerRef}
      onMouseMove={handleMouseMove}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      className="relative select-none flex flex-col items-center justify-center p-0 touch-none"
    >
      {/* Draggable Physics & Magnetic 3D Tilt Container */}
      <motion.div
        drag
        dragSnapToOrigin
        dragElastic={0.7}
        dragTransition={{ bounceStiffness: 450, bounceDamping: 20 }}
        style={{
          x: isDragging ? dragX : hoverTranslateX,
          y: isDragging ? dragY : hoverTranslateY,
          rotateZ: isDragging ? dragRotateZ : 0,
          rotateX: isDragging ? dragRotateX : hoverRotateX,
          rotateY: isDragging ? 0 : hoverRotateY,
          perspective: 1000,
        }}
        onDragStart={() => setIsDragging(true)}
        onDragEnd={() => {
          setIsDragging(false);
          mouseX.set(0);
          mouseY.set(0);
        }}
        whileHover={{ scale: 1.04 }}
        whileTap={{ scale: 1.08 }}
        whileDrag={{ scale: 1.12 }}
        className="relative z-10 p-0 rounded-2xl group touch-none select-none cursor-grab active:cursor-grabbing"
      >
        {/* Ambient Floating Motion (Breathing when idle) */}
        <motion.div
          animate={
            isDragging
              ? { y: 0, rotateZ: 0 }
              : {
                y: [0, -6, 0],
                rotateZ: [-0.6, 0.6, -0.6],
              }
          }
          transition={{
            duration: 4.5,
            repeat: Infinity,
            ease: "easeInOut",
          }}
          className="relative z-10 flex flex-col items-center justify-center pointer-events-none select-none"
        >
          {logoType === "video" ? (
            <video
              src={logoUrl}
              autoPlay
              loop
              muted
              playsInline
              draggable={false}
              className="w-full max-w-[240px] sm:max-w-[320px] h-auto invert pointer-events-none select-none transition-transform duration-300"
            />
          ) : (
            <img
              src={thumbImage(logoUrl, 640)}
              alt="DenySpace"
              loading="lazy"
              decoding="async"
              draggable={false}
              className="w-full max-w-[240px] sm:max-w-[320px] h-auto invert pointer-events-none select-none transition-transform duration-300"
            />
          )}
        </motion.div>
      </motion.div>
    </div>
  );
}

import { useWebsiteSectionConfig } from "@/lib/websiteSections";

// CMS copy keeps the editor's hard line breaks. Blank lines separate
// paragraphs; single line breaks become spaces so the text flows naturally.
// Only the layout changes: the words themselves are not edited.
function toParagraphs(text: string): string[] {
  return text
    .split(/\n\s*\n/)
    .map((block) =>
      block
        .replace(/\s*\n\s*/g, " ")
        // "CULTURE.A" -> "CULTURE. A": a sentence end glued to the next capital word
        .replace(/([A-Z]\.)(?=[A-Z])/g, "$1 ")
        .trim(),
    )
    .filter(Boolean);
}

export function DenySpace() {
  const { config: cfg, isVisible: visible } = useWebsiteSectionConfig<DenySpaceConfig>("denyspace", DEFAULTS);

  if (!visible) return null;

  const bg = cfg.bg_color ?? "#080808";
  const bgMediaUrl = cfg.bg_media_url?.trim() || "/videos/runclub-1.mp4";
  const bgMediaType = cfg.bg_media_url?.trim() ? cfg.bg_media_type : "video";
  const hasBgMedia = !!bgMediaUrl;

  return (
    <section
      className="dark-section group/spot py-8 sm:py-12 px-4 sm:px-8 lg:px-16 relative overflow-hidden bg-[#080808] text-white select-none"
      style={hasBgMedia ? undefined : { background: bg }}
      onMouseMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        e.currentTarget.style.setProperty("--spot-x", `${e.clientX - rect.left}px`);
        e.currentTarget.style.setProperty("--spot-y", `${e.clientY - rect.top}px`);
      }}
    >
      {/* Subtle cursor-following radial spotlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[2] opacity-0 group-hover/spot:opacity-100 transition-opacity duration-500"
        style={{
          background:
            "radial-gradient(520px circle at var(--spot-x, 50%) var(--spot-y, 50%), rgba(255,255,255,0.08), transparent 65%)",
        }}
      />
      {/* BACKGROUND MEDIA IF CONFIGURED */}
      {hasBgMedia && (
        bgMediaType === "video" ? (
          <video src={bgMediaUrl} autoPlay loop muted playsInline className="absolute inset-0 w-full h-full object-cover" />
        ) : (
          <img {...responsiveImage(bgMediaUrl, { maxWidth: 3200, sizes: "100vw" })} style={skeletonStyle} alt="" loading="lazy" decoding="async" className="absolute inset-0 w-full h-full object-cover" />
        )
      )}

      {/* Dark overlay for background media legibility */}
      {hasBgMedia && (
        <div className="absolute inset-0 bg-black/75 z-[1]" />
      )}
      {/* MAIN CONTAINER */}
      <div className="max-w-[840px] mx-auto relative z-10 text-center flex flex-col items-center">
        {/* DENY SPACE LOGO WITH FULL 3D INTERACTIVE MAGNETIC TILT & DRAGGABLE PHYSICS */}
        <motion.div
          initial={{ opacity: 0, scale: 0.92 }}
          whileInView={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
          viewport={{ once: true }}
          className="relative flex flex-col items-center mb-1 mt-0"
        >
          {/* Interactive Playable Physics & Magnetic Tilt Logo Component */}
          {cfg.logo_url && <PlayableDenyLogo logoUrl={cfg.logo_url} logoType={cfg.logo_type} />}
        </motion.div>

        {/* SUB-HEADLINE */}
        <motion.p
          initial={{ opacity: 0, y: 10 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          viewport={{ once: true }}
          className="text-xs sm:text-sm font-medium tracking-[0.2em] uppercase text-white mb-6 flex items-center justify-center gap-2"
        >
          <span className="text-white/40">—</span> A CULTURE. A COMMUNITY. A SPACE FOR WHAT’S NEXT. <span className="text-white/40">—</span>
        </motion.p>

        {/* BODY DESCRIPTION */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.3 }}
          viewport={{ once: true }}
          className="max-w-2xl mx-auto mb-10 space-y-4 text-sm sm:text-base leading-relaxed text-center text-white/85"
        >
          {toParagraphs(cfg.description).map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </motion.div>

        {/* BENEFITS GRID WITHOUT DIVIDER LINES */}
        <div className="w-full grid grid-cols-2 sm:grid-cols-4 gap-6 sm:gap-4 mb-12 py-4">
          {cfg.benefits.slice(0, 4).map((b, idx) => {
            const Icon = ICON_MAP[b.icon] ?? Star;
            return (
              <motion.div
                key={idx}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.15 + idx * 0.08 }}
                viewport={{ once: true }}
                className="flex flex-col items-center gap-3 px-3 group"
              >
                {/* Circular Icon with Glow Halo */}
                <div className="size-16 sm:size-18 rounded-full border border-white/30 flex items-center justify-center bg-black/60 shadow-[0_0_25px_rgba(255,255,255,0.12)] group-hover:border-white group-hover:shadow-[0_0_35px_rgba(255,255,255,0.3)] transition-all duration-300">
                  <Icon className="size-6 sm:size-7 text-white stroke-[1.5]" />
                </div>
                <div className="text-xs font-semibold tracking-[0.16em] uppercase text-white mt-1">
                  {b.label}
                </div>
                <p className="text-xs text-white/70 leading-snug max-w-[160px]">
                  {b.desc}
                </p>
              </motion.div>
            );
          })}
        </div>

        {/* JOIN DENYSPACE CTA BUTTON (OUTLINE INITIALLY, SOLID WHITE ON HOVER) */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.4 }}
          viewport={{ once: true }}
        >
          <SiteLink
            href={cfg.cta_href}
            className="cta cta-light h-12 sm:h-14 px-8 sm:px-10"
          >
            {cfg.cta_label}
          </SiteLink>
        </motion.div>
      </div>
    </section>
  );
}
