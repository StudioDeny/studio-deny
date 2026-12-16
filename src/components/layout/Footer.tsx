import { useEffect, useState, useRef } from "react";
import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";
import { Link } from "@tanstack/react-router";
import { SiteLink } from "@/components/ui/SiteLink";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { Newsletter } from "./Newsletter";
import { InstagramLogo, YoutubeLogo, ChatCircle, ArrowUpRight, ArrowUp } from "@phosphor-icons/react";
import { supabase } from "@/lib/supabase";
import { getBrandSettings, instagramHref, whatsappHref, outsideHref } from "@/lib/brand";
import type { NavMenuItem, BrandSettings } from "@/types/database";

type FooterColumn = { h: string; l: NavMenuItem[] };

function MagneticFooterLogo() {
  const containerRef = useRef<HTMLDivElement>(null);
  const dragX = useMotionValue(0);
  const dragY = useMotionValue(0);
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const [isDragging, setIsDragging] = useState(false);

  const springConfig = { damping: 24, stiffness: 190, mass: 0.5 };

  const hoverRotateX = useSpring(useTransform(mouseY, [-0.5, 0.5], [12, -12]), springConfig);
  const hoverRotateY = useSpring(useTransform(mouseX, [-0.5, 0.5], [-12, 12]), springConfig);
  const hoverTranslateX = useSpring(useTransform(mouseX, [-0.5, 0.5], [-10, 10]), springConfig);
  const hoverTranslateY = useSpring(useTransform(mouseY, [-0.5, 0.5], [-10, 10]), springConfig);

  const dragRotateZ = useTransform(dragX, [-200, 200], [-20, 20]);
  const dragRotateX = useTransform(dragY, [-150, 150], [15, -15]);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!containerRef.current || isDragging) return;
    const rect = containerRef.current.getBoundingClientRect();
    const xPct = (e.clientX - rect.left) / rect.width - 0.5;
    const yPct = (e.clientY - rect.top) / rect.height - 0.5;
    mouseX.set(xPct);
    mouseY.set(yPct);
  };

  const handleMouseLeave = () => {
    mouseX.set(0);
    mouseY.set(0);
  };

  return (
    <div
      ref={containerRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="relative select-none inline-block touch-none"
    >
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
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 1.08 }}
        whileDrag={{ scale: 1.1 }}
        className="relative z-10 touch-none select-none cursor-grab active:cursor-grabbing inline-block"
      >
        <motion.div
          animate={
            isDragging
              ? { y: 0, rotateZ: 0 }
              : {
                y: [0, -4, 0],
                rotateZ: [-0.5, 0.5, -0.5],
              }
          }
          transition={{
            duration: 4.5,
            repeat: Infinity,
            ease: "easeInOut",
          }}
          className="inline-block"
        >
          <Link to="/" className="inline-block">
            <BrandLogo className="text-zinc-950" style={{ fontSize: "28px" }} />
          </Link>
        </motion.div>
      </motion.div>
    </div>
  );
}

export function Footer() {
  // Only what's set in Admin → Navigation (footer) and Admin → Settings.
  const [cols, setCols] = useState<FooterColumn[]>([]);
  const [brand, setBrand] = useState<Partial<BrandSettings>>({});

  useEffect(() => {
    supabase
      .from("navigation_menus")
      .select("items")
      .eq("location", "footer")
      .single()
      .then(({ data }) => {
        const items = (data?.items as NavMenuItem[] | undefined) ?? [];
        const grouped = new Map<string, NavMenuItem[]>();
        for (const item of items) {
          const key = item.group?.trim() || "MORE";
          if (!grouped.has(key)) grouped.set(key, []);
          grouped.get(key)!.push(item);
        }
        setCols(Array.from(grouped.entries()).map(([h, l]) => ({ h, l })));
      });

    getBrandSettings().then(setBrand);
  }, []);

  const tagline = brand.tagline?.trim();
  const socials = [
    { href: instagramHref(brand.social_instagram), label: "Instagram", Icon: InstagramLogo },
    { href: outsideHref(brand.social_youtube), label: "YouTube", Icon: YoutubeLogo },
    { href: whatsappHref(brand.social_whatsapp), label: "WhatsApp", Icon: ChatCircle },
  ].filter((s): s is { href: string; label: string; Icon: typeof InstagramLogo } => !!s.href);

  return (
    <footer className="border-t border-black/8 mt-12 rounded-none bg-white pb-20 sm:pb-0">
      {/* Upper footer */}
      <div className="rounded-none bg-white">
        <div className="relative z-[1] px-4 sm:px-8 lg:px-14 py-9 md:py-11 flex flex-col md:flex-row gap-8 md:gap-12 lg:gap-16 max-w-[1680px] mx-auto">
          {/* Brand column */}
          <div className="md:w-[260px] lg:w-[300px] shrink-0">
            <MagneticFooterLogo />
            {tagline && (
              <p className="mt-3 font-normal text-zinc-600 leading-relaxed whitespace-pre-line text-[13px] max-w-[240px]">
                {tagline}
              </p>
            )}

            <div className="mt-5">
              <Newsletter />
            </div>

            {socials.length > 0 && (
              <div className="mt-4 flex items-center gap-2">
                {socials.map(({ href, label, Icon }) => (
                  <a key={label} href={href} target="_blank" rel="noopener noreferrer" aria-label={label}
                    className="size-8 rounded-none border border-black/12 flex items-center justify-center text-zinc-600 hover:border-zinc-950 hover:bg-zinc-950 hover:text-white transition-colors duration-200">
                    <Icon className="size-3.5" weight="regular" />
                  </a>
                ))}
              </div>
            )}
          </div>

          {/* Link columns — admin-managed via /admin/navigation (footer tab), grouped by
              each item's "group" field. Adding a new group there creates a whole new column. */}
          <div className="flex-1 grid grid-cols-2 sm:grid-cols-3 gap-6 md:gap-10">
            {cols.map((c) => (
              <div key={c.h}>
                <div className="text-[10px] font-medium tracking-[0.22em] uppercase text-zinc-500 mb-3.5">
                  {c.h}
                </div>
                <ul className="space-y-2">
                  {c.l.map((i) => (
                    <li key={`${i.label}-${i.href}`}>
                      <SiteLink
                        href={i.href}
                        className="font-normal text-[13px] text-zinc-800 hover:text-zinc-950 hover:underline underline-offset-4 transition-colors duration-200 hover:translate-x-0.5 inline-block"
                      >
                        {i.label}
                      </SiteLink>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Brand strip: solid #111111, huge white "Studio Deny." in the logo lettering; on hover
          white sweeps in from the left and the letters turn black — the logo inverted. */}
      <Link to="/" className="btn-fill group block bg-[#111111] text-white rounded-none" aria-label="STUDIO DENY home">
        <span className="btn-fill-bg bg-white" />
        <span className="relative z-[1] block max-w-[1680px] mx-auto px-4 sm:px-8 lg:px-14 py-4 md:py-5">
          <span className="block brand-logo-type font-medium tracking-[-0.04em] text-white group-hover:text-[#111111] transition-colors duration-500 min-w-0" style={{ fontSize: "clamp(30px, 5.5vw, 76px)" }}>
            Studio Deny.
          </span>
        </span>
      </Link>

      {/* Studio credit, set as a signature rather than a badge */}
      <div
        className="group/credit relative overflow-hidden bg-[#111111] border-t border-white/[0.08] rounded-none"
        onMouseMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          e.currentTarget.style.setProperty("--spot-x", `${e.clientX - rect.left}px`);
          e.currentTarget.style.setProperty("--spot-y", `${e.clientY - rect.top}px`);
        }}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-0 group-hover/credit:opacity-100 transition-opacity duration-500"
          style={{
            background:
              "radial-gradient(360px circle at var(--spot-x, 50%) var(--spot-y, 50%), rgba(255,255,255,0.06), transparent 70%)",
          }}
        />
        <div className="relative z-[1] max-w-[1680px] mx-auto px-4 sm:px-8 lg:px-14 py-3 flex flex-col sm:flex-row items-center justify-center md:justify-start gap-2 sm:gap-3.5">
          <span className="text-[10px] font-medium tracking-[0.22em] uppercase text-white/50">
            Maintained &amp; Developed By
          </span>
          <span aria-hidden className="hidden sm:block h-px w-6 bg-white/20" />
          <a
            href="https://www.artechstudio.co.in/"
            target="_blank"
            rel="noopener noreferrer"
            className="group relative inline-flex items-center gap-1.5 brand-logo-type font-medium text-white text-sm"
          >
            AR Tech Studio
            <ArrowUpRight
              className="size-3.5 text-white/50 transition-all duration-300 group-hover:text-white group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
              strokeWidth={1.75}
            />
            <span
              aria-hidden
              className="absolute left-0 right-5 -bottom-1 h-px bg-white origin-left scale-x-0 transition-transform duration-500 ease-out group-hover:scale-x-100"
            />
          </a>
        </div>
      </div>

      <div className="border-t border-black/8 rounded-none bg-[#F4F4F5]">
        <div className="max-w-[1680px] mx-auto px-4 sm:px-8 lg:px-14 py-3.5 flex flex-col md:flex-row flex-wrap gap-3 md:gap-x-6 items-center justify-center md:justify-between">
          <div className="w-full md:w-auto min-w-0 text-[10px] font-medium tracking-[0.2em] uppercase text-zinc-600 text-center break-words">
            © {new Date().getFullYear()} Studio Deny · All Rights Reserved
          </div>
          <div className="w-full md:w-auto flex flex-wrap justify-center items-center gap-5 sm:gap-6 text-[10px] font-medium tracking-[0.2em] uppercase text-zinc-600">
            <Link to="/privacy" className="hover:text-zinc-950 transition-colors">Privacy</Link>
            <Link to="/terms" className="hover:text-zinc-950 transition-colors">Terms</Link>
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
              className="group inline-flex items-center gap-1.5 hover:text-zinc-950 transition-colors uppercase"
            >
              Back to top
              <ArrowUp className="size-3 transition-transform duration-300 group-hover:-translate-y-0.5" weight="bold" />
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
