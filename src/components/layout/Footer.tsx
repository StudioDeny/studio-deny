import { useEffect, useState, useRef } from "react";
import { motion, useMotionValue, useSpring, useReducedMotion } from "framer-motion";
import { Link } from "@tanstack/react-router";
import { SiteLink } from "@/components/ui/SiteLink";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { Newsletter } from "./Newsletter";
import { InstagramLogo, YoutubeLogo, ChatCircle } from "@phosphor-icons/react";
import { supabase } from "@/lib/supabase";
import { getBrandSettings, instagramHref, whatsappHref, outsideHref } from "@/lib/brand";
import type { NavMenuItem, BrandSettings } from "@/types/database";

type FooterColumn = { h: string; l: NavMenuItem[] };

export function Footer() {
  // Only what's set in Admin → Navigation (footer) and Admin → Settings.
  const [cols, setCols] = useState<FooterColumn[]>([]);
  const [brand, setBrand] = useState<Partial<BrandSettings>>({});
  const logoRef = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();
  const magX = useMotionValue(0);
  const magY = useMotionValue(0);
  const magR = useMotionValue(0);
  const springX = useSpring(magX, { stiffness: 260, damping: 14, mass: 0.4 });
  const springY = useSpring(magY, { stiffness: 260, damping: 14, mass: 0.4 });
  const springR = useSpring(magR, { stiffness: 220, damping: 12, mass: 0.4 });

  const onLogoMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reduceMotion || e.pointerType !== "mouse" || !logoRef.current) return;
    const r = logoRef.current.getBoundingClientRect();
    const dx = e.clientX - (r.left + r.width / 2);
    const dy = e.clientY - (r.top + r.height / 2);
    magX.set(dx * 0.35);
    magY.set(dy * 0.45);
    magR.set((dx / Math.max(r.width, 1)) * 10);
  };

  const onLogoLeave = () => {
    magX.set(0);
    magY.set(0);
    magR.set(0);
  };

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
    <footer className="rounded-none bg-[#DEDFE2] pb-20 sm:pb-0">
      {/* Upper minimal editorial grid */}
      <div className="px-3 sm:px-5 lg:px-6 py-8 md:py-10 flex flex-col lg:flex-row justify-between gap-10 lg:gap-16">
        {/* Brand + Newsletter */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="lg:w-[300px] shrink-0 flex flex-col justify-between gap-5"
        >
          <div>
            <div
              ref={logoRef}
              onPointerMove={onLogoMove}
              onPointerLeave={onLogoLeave}
              className="inline-block -m-4 p-4"
            >
              <motion.div
                style={{ x: springX, y: springY, rotate: springR }}
                whileTap={{ scale: 0.94 }}
                className="inline-block will-change-transform"
              >
                <Link to="/" className="inline-block">
                  <BrandLogo className="text-zinc-950 text-xl" />
                </Link>
              </motion.div>
            </div>
            {tagline && (
              <p className="mt-2 font-normal text-zinc-500 leading-relaxed whitespace-pre-line text-xs max-w-[240px]">
                {tagline}
              </p>
            )}
          </div>

          <div className="max-w-[280px]">
            <Newsletter />
          </div>

          {socials.length > 0 && (
            <div className="flex items-center gap-4">
              {socials.map(({ href, label, Icon }) => (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={label}
                  className="text-zinc-400 hover:text-zinc-950 transition-colors duration-200"
                >
                  <Icon className="size-4" weight="regular" />
                </a>
              ))}
            </div>
          )}
        </motion.div>

        {/* Link columns */}
        <div className="flex-1 grid grid-cols-2 sm:grid-cols-3 gap-8 md:gap-12 lg:max-w-3xl">
          {cols.map((c, idx) => (
            <motion.div
              key={c.h}
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1], delay: 0.05 * (idx + 1) }}
            >
              <div className="text-[10px] font-medium tracking-[0.18em] uppercase text-zinc-400 mb-3">
                {c.h}
              </div>
              <ul className="space-y-2">
                {c.l.map((i) => (
                  <li key={`${i.label}-${i.href}`}>
                    <SiteLink
                      href={i.href}
                      className="font-normal text-[12.5px] text-zinc-700 hover:text-zinc-950 transition-colors duration-150 inline-block"
                    >
                      {i.label}
                    </SiteLink>
                  </li>
                ))}
              </ul>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Minimal bottom bar */}
      <div className="bg-[#D5D7DB] text-[#52545A] border-t border-black/8 rounded-none">
        <div className="px-3 sm:px-5 lg:px-6 py-3.5 flex flex-col sm:flex-row flex-wrap items-center justify-between gap-3 text-[10.5px] font-medium tracking-[0.14em] uppercase">
          <span>© {new Date().getFullYear()} Studio Deny · All Rights Reserved</span>

          <a
            href="https://www.artechstudio.co.in/"
            target="_blank"
            rel="noopener noreferrer"
            className="text-zinc-500 hover:text-zinc-950 transition-colors"
          >
            By AR Tech Studio
          </a>

          <div className="flex items-center gap-5">
            <Link to="/privacy" className="hover:text-zinc-950 transition-colors">
              Privacy
            </Link>
            <Link to="/terms" className="hover:text-zinc-950 transition-colors">
              Terms
            </Link>
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
              className="hover:text-zinc-950 transition-colors uppercase"
            >
              Top
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
