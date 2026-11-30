import { useEffect, useState, useRef } from "react";
import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";
import { Link } from "@tanstack/react-router";
import { SiteLink } from "@/components/ui/SiteLink";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { Newsletter } from "./Newsletter";
import { Instagram, Youtube, MessageCircle, ArrowUpRight, ArrowUp } from "lucide-react";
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
            <BrandLogo className="text-foreground transition-colors duration-500 group-hover/top:text-white" style={{ fontSize: "28px" }} />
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
    { href: instagramHref(brand.social_instagram), label: "Instagram", Icon: Instagram },
    { href: outsideHref(brand.social_youtube), label: "YouTube", Icon: Youtube },
    { href: whatsappHref(brand.social_whatsapp), label: "WhatsApp", Icon: MessageCircle },
  ].filter((s): s is { href: string; label: string; Icon: typeof Instagram } => !!s.href);

  return (
    <footer className="border-t border-border mt-16 rounded-none" style={{ background: "var(--color-surface)" }}>
      {/* Upper footer: the logo's black sweeps in from the left on hover; text
          turns white and the logo block flips to white so it stays visible. */}
      <div className="btn-fill group/top rounded-none">
        <span className="btn-fill-bg bg-foreground" aria-hidden="true" />
        <div className="relative z-[1] px-4 sm:px-8 lg:px-14 py-8 md:py-10 flex flex-col md:flex-row gap-8 md:gap-12 lg:gap-16 max-w-[1680px] mx-auto">
          {/* Brand column */}
          <div className="md:w-[260px] lg:w-[300px] shrink-0">
            <MagneticFooterLogo />
            {tagline && (
              <p className="mt-3 font-semibold text-foreground/75 group-hover/top:text-white/85 transition-colors duration-500 leading-relaxed whitespace-pre-line" style={{ fontSize: "13.5px", maxWidth: "240px" }}>
                {tagline}
              </p>
            )}

            <div className="mt-5">
              <Newsletter />
            </div>

            {socials.length > 0 && (
              <div className="mt-4 flex items-center gap-2.5">
                {socials.map(({ href, label, Icon }) => (
                  <a key={label} href={href} target="_blank" rel="noopener noreferrer" aria-label={label}
                    className="size-8 border border-border flex items-center justify-center text-muted-foreground group-hover/top:border-white/60 group-hover/top:text-white hover:!border-white hover:bg-white hover:!text-foreground transition-colors duration-500">
                    <Icon className="size-3.5" />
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
                <div className="text-mono font-semibold text-primary group-hover/top:text-white transition-colors duration-500 mb-3.5" style={{ fontSize: "11px", letterSpacing: "0.26em" }}>{c.h}</div>
                <ul className="space-y-2">
                  {c.l.map((i) => (
                    <li key={`${i.label}-${i.href}`}>
                      <SiteLink
                        href={i.href}
                        className="font-semibold text-foreground/80 group-hover/top:text-white/85 hover:!text-white hover:underline underline-offset-4 transition-colors duration-500 hover:translate-x-0.5 inline-block"
                        style={{ fontSize: "13.5px" }}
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

      {/* Brand strip: solid black, huge white "Studio Deny." in the logo lettering; on hover
          white sweeps in from the left and the letters turn black — the logo inverted. */}
      <Link to="/" className="btn-fill group block bg-foreground text-white rounded-none" aria-label="STUDIO DENY home">
        <span className="btn-fill-bg bg-white" />
        <span className="relative z-[1] block max-w-[1680px] mx-auto px-4 sm:px-8 lg:px-14 py-4 md:py-5">
          <span className="block brand-logo-type text-white group-hover:text-foreground transition-colors duration-500 min-w-0" style={{ fontSize: "clamp(34px, 6.5vw, 92px)" }}>
            Studio Deny.
          </span>
        </span>
      </Link>

      {/* Studio credit, set as a signature rather than a badge: a quiet label,
          a hairline, and the studio name in the wordmark's typeface. It
          continues the black of the brand strip above so the two read as one
          block, and stays deliberately smaller than the brand it sits under. */}
      <div className="bg-foreground border-t border-white/[0.08]">
        <div className="max-w-[1680px] mx-auto px-4 sm:px-8 lg:px-14 py-3.5 flex flex-col sm:flex-row items-center justify-center md:justify-start gap-2 sm:gap-3.5">
          <span className="text-mono font-semibold text-white/60" style={{ fontSize: "11px", letterSpacing: "0.28em" }}>
            MAINTAINED &amp; DEVELOPED BY
          </span>
          <span aria-hidden className="hidden sm:block h-px w-8 bg-white/25" />
          <a
            href="https://www.artechstudio.co.in/"
            target="_blank"
            rel="noopener noreferrer"
            className="group relative inline-flex items-center gap-1.5 brand-logo-type text-white"
            style={{ fontSize: "15px" }}
          >
            AR Tech Studio
            <ArrowUpRight
              className="size-3.5 text-white/50 transition-all duration-300 group-hover:text-white group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
              strokeWidth={1.75}
            />
            {/* Underline draws in from the left on hover. */}
            <span
              aria-hidden
              className="absolute left-0 right-5 -bottom-1 h-px bg-white origin-left scale-x-0 transition-transform duration-500 ease-out group-hover:scale-x-100"
            />
          </a>
        </div>
      </div>

      <div className="border-t border-border" style={{ background: "var(--color-muted)" }}>
        <div className="max-w-[1680px] mx-auto px-4 sm:px-8 lg:px-14 py-4 flex flex-col md:flex-row flex-wrap gap-3 md:gap-x-6 items-center justify-center md:justify-between">
          <div className="w-full md:w-auto min-w-0 text-mono font-semibold text-foreground/75 text-center break-words" style={{ fontSize: "11px", letterSpacing: "0.2em" }}>
            © {new Date().getFullYear()} STUDIO DENY · ALL RIGHTS RESERVED
          </div>
          <div className="w-full md:w-auto flex flex-wrap justify-center items-center gap-5 sm:gap-6 text-mono font-semibold text-foreground/75" style={{ fontSize: "11px", letterSpacing: "0.2em" }}>
            <Link to="/privacy" className="hover:text-foreground transition-colors">PRIVACY</Link>
            <Link to="/terms" className="hover:text-foreground transition-colors">TERMS</Link>
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
              className="group inline-flex items-center gap-1.5 hover:text-foreground transition-colors"
            >
              BACK TO TOP
              <ArrowUp className="size-3.5 transition-transform duration-300 group-hover:-translate-y-0.5" strokeWidth={1.75} />
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
