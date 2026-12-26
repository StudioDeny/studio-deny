import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { MapPin, Clock, ArrowUpRight } from "@phosphor-icons/react";
import { getBrandSettings } from "@/lib/brand";
import { useWebsiteSectionConfig } from "@/lib/websiteSections";

type StorefrontConfig = {
  city?: string;
  address?: string;
  hours?: string;
  directions_url?: string;
  images?: string[];
};

const DEFAULT_CFG: StorefrontConfig = {
  city: "VIZAG",
  address:
    "4-46-3, Junction, Near Laxmi Ganapathi Temple, Lawsons Bay Colony, Pedda Waltair, Visakhapatnam, Andhra Pradesh 530017, India",
  hours: "11:00 AM – 9:00 PM",
  directions_url:
    "https://www.google.com/maps/search/?api=1&query=4-46-3%2C%20Junction%2C%20Near%20Laxmi%20Ganapathi%20Temple%2C%20Lawsons%20Bay%20Colony%2C%20Pedda%20Waltair%2C%20Visakhapatnam%2C%20Andhra%20Pradesh%20530017%2C%20India",
  images: [
    "/images/store/store-front.jpg",
    "/images/store/store-interior.jpg",
    "/images/store/store-racks.jpg",
  ],
};

export function StorefrontSection() {
  const { config: cfg } = useWebsiteSectionConfig<StorefrontConfig>("storefront", DEFAULT_CFG);
  const [brandHours, setBrandHours] = useState<string | undefined>();

  useEffect(() => {
    getBrandSettings().then((b) => {
      if (b.support_hours?.trim()) setBrandHours(b.support_hours.trim());
    });
  }, []);

  const city = cfg.city || DEFAULT_CFG.city!;
  const address = cfg.address || DEFAULT_CFG.address!;
  const hours = cfg.hours || brandHours || DEFAULT_CFG.hours!;
  const directionsUrl =
    cfg.directions_url ||
    DEFAULT_CFG.directions_url ||
    `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;
  const imgs = (cfg.images ?? []).filter(Boolean);
  const displayImgs = imgs.length >= 3 ? imgs : DEFAULT_CFG.images!;

  return (
    <section className="relative overflow-x-clip bg-background text-zinc-950 py-10 sm:py-12 px-4 sm:px-8 lg:px-10">
      {/* Top hairline bar */}
      <div className="max-w-[1220px] mx-auto flex items-center gap-4 sm:gap-8 mb-7 sm:mb-8">
        <span className="font-display font-bold text-xs sm:text-sm tracking-[0.04em] uppercase text-zinc-950 whitespace-nowrap">
          Studio Deny<sup className="text-[8px] ml-0.5 font-normal">®</sup>
        </span>
        <div className="h-px flex-1 bg-zinc-950/25" aria-hidden="true" />
        <span className="font-mono text-[10.5px] font-medium uppercase tracking-[0.18em] text-zinc-600 whitespace-nowrap">
          Our Store <span className="mx-1.5 text-zinc-950/30">/</span> {city}
        </span>
      </div>

      {/* Compact 3-column layout (~540px tall so the entire section fits in one screen) */}
      <div className="max-w-[1220px] mx-auto grid grid-cols-1 lg:grid-cols-[270px_minmax(0,2.5fr)_minmax(0,1fr)] gap-6 lg:gap-4 items-center">
        {/* Column 1: Editorial title + outlined info box + light CTA */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          className="flex flex-col justify-between gap-6 self-stretch"
        >
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <span className="font-mono text-[10.5px] font-medium uppercase tracking-[0.18em] text-zinc-600 whitespace-nowrap">
                Visit us
              </span>
              <span className="h-px w-14 bg-zinc-950/30" aria-hidden="true" />
            </div>

            <h2 className="font-display font-bold uppercase text-zinc-950 tracking-[-0.04em] leading-[0.9] text-[clamp(2.8rem,4.2vw,3.9rem)]">
              Our
              <br />
              Store
            </h2>

            <p className="text-[13px] text-zinc-600 leading-relaxed max-w-[270px]">
              Experience Studio Deny in person. Explore the full collection, feel the fabrics, and get your perfect fit.
            </p>
          </div>

          <div className="space-y-4">
            {/* Subtle outlined light info card */}
            <div className="rounded-2xl border border-zinc-950/20 bg-white/35 backdrop-blur-[2px] p-5 space-y-4">
              <div className="flex items-start gap-3">
                <MapPin className="size-4.5 text-zinc-950 shrink-0 mt-0.5" weight="regular" />
                <div className="min-w-0">
                  <div className="font-display font-bold text-sm uppercase tracking-[0.03em] text-zinc-950">
                    {city}
                  </div>
                  <p className="text-[12px] text-zinc-600 leading-relaxed mt-1">
                    {address}
                  </p>
                </div>
              </div>

              <div className="h-px bg-zinc-950/15" aria-hidden="true" />

              <div className="flex items-start gap-3">
                <Clock className="size-4.5 text-zinc-950 shrink-0 mt-0.5" weight="regular" />
                <div className="min-w-0">
                  <div className="font-display font-semibold text-[13px] text-zinc-950">
                    Open Daily
                  </div>
                  <p className="text-[12px] text-zinc-600 mt-0.5 tabular-nums">
                    {hours}
                  </p>
                </div>
              </div>
            </div>

            {/* Dark button with thin divider + ArrowUpRight */}
            <a
              href={directionsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex items-center justify-between w-full h-12 rounded-xl bg-zinc-950 text-white hover:bg-zinc-800 transition-colors overflow-hidden"
            >
              <span className="flex-1 text-center text-[13px] font-semibold tracking-[-0.01em]">
                Get Directions
              </span>
              <span className="w-12 h-full border-l border-white/20 flex items-center justify-center shrink-0">
                <ArrowUpRight className="size-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </span>
            </a>
          </div>
        </motion.div>

        {/* Column 2: Center hero storefront photo (exact 1:1 square, 0% crop) */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 0.55, delay: 0.05, ease: [0.22, 1, 0.36, 1] }}
          className="relative aspect-square overflow-hidden rounded-2xl bg-[#D8DADF] shadow-[0_20px_44px_-18px_rgba(0,0,0,0.3)]"
        >
          <img
            src={displayImgs[0]}
            alt={`Studio Deny ${city} — storefront`}
            loading="lazy"
            decoding="async"
            className="w-full h-full object-cover object-center transition-transform duration-700 ease-out hover:scale-[1.03]"
          />
        </motion.div>

        {/* Column 3: Two stacked 4:5 interior photos (exact natural ratio, 0% crop) */}
        <div className="grid grid-cols-2 lg:grid-cols-1 gap-3 lg:gap-4">
          {[displayImgs[1], displayImgs[2]].map((src, idx) => (
            <motion.div
              key={src}
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.55, delay: 0.1 + idx * 0.06, ease: [0.22, 1, 0.36, 1] }}
              className="relative aspect-[4/5] overflow-hidden rounded-2xl bg-[#D8DADF] shadow-[0_14px_30px_-16px_rgba(0,0,0,0.22)]"
            >
              <img
                src={src}
                alt={`Studio Deny ${city} — interior ${idx + 1}`}
                loading="lazy"
                decoding="async"
                className="w-full h-full object-cover object-center transition-transform duration-700 ease-out hover:scale-[1.04]"
              />
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
