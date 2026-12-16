import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { SiteLink } from "@/components/ui/SiteLink";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { Newsletter } from "./Newsletter";
import { InstagramLogo, YoutubeLogo, ChatCircle, ArrowUpRight, ArrowUp } from "@phosphor-icons/react";
import { supabase } from "@/lib/supabase";
import { getBrandSettings, instagramHref, whatsappHref, outsideHref } from "@/lib/brand";
import type { NavMenuItem, BrandSettings } from "@/types/database";

type FooterColumn = { h: string; l: NavMenuItem[] };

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
    <footer className="border-t border-black/8 rounded-none bg-[#FAFAFA] pb-20 sm:pb-0">
      {/* Upper minimal editorial grid */}
      <div className="px-3 sm:px-5 lg:px-6 py-8 md:py-10 flex flex-col lg:flex-row justify-between gap-10 lg:gap-16">
        {/* Brand + Newsletter */}
        <div className="lg:w-[300px] shrink-0 flex flex-col justify-between gap-5">
          <div>
            <Link to="/" className="inline-block hover:opacity-75 transition-opacity">
              <BrandLogo className="text-zinc-950 text-xl" />
            </Link>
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
        </div>

        {/* Link columns */}
        <div className="flex-1 grid grid-cols-2 sm:grid-cols-3 gap-8 md:gap-12 lg:max-w-3xl">
          {cols.map((c) => (
            <div key={c.h}>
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
            </div>
          ))}
        </div>
      </div>

      {/* Minimal bottom bar */}
      <div className="bg-[#F4F4F5] text-zinc-500 border-t border-black/8 rounded-none">
        <div className="px-3 sm:px-5 lg:px-6 py-3.5 flex flex-col sm:flex-row flex-wrap items-center justify-between gap-3 text-[10.5px] font-medium tracking-[0.14em] uppercase">
          <span>© {new Date().getFullYear()} Studio Deny · All Rights Reserved</span>

          <a
            href="https://www.artechstudio.co.in/"
            target="_blank"
            rel="noopener noreferrer"
            className="group inline-flex items-center gap-1 text-zinc-500 hover:text-zinc-950 transition-colors"
          >
            <span>By AR Tech Studio</span>
            <ArrowUpRight className="size-3 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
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
              className="group inline-flex items-center gap-1 hover:text-zinc-950 transition-colors uppercase"
            >
              <span>Top</span>
              <ArrowUp className="size-3 transition-transform duration-200 group-hover:-translate-y-0.5" weight="bold" />
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
