import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { SiteLink } from "@/components/ui/SiteLink";
import { motion, AnimatePresence } from "framer-motion";
import {
 X, Trophy, Lock, Zap, Gift, Truck, RotateCcw, ShieldCheck, Star,
 Sparkles, Heart, Award, Package, Clock, CheckCircle, type LucideIcon,
} from "lucide-react";
import { getLoyaltySettings, DEFAULT_LOYALTY_SETTINGS } from "@/lib/settings";
import { supabase } from "@/lib/supabase";
import type { PopupPromo } from "@/types/database";

import { useAuth } from "@/context/AuthContext";
import { responsiveImage, thumbImage } from "@/lib/image";

const ICON_MAP: Record<string, LucideIcon> = {
  Lock, Zap, Gift, Trophy, Truck, RotateCcw, ShieldCheck, Star,
  Sparkles, Heart, Award, Package, Clock, CheckCircle,
};

/** Loyalty popup for logged-in members — once per account per browser. */
export function LoyaltyModal() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  // Admin → Popup settings; the popup never shows built-in text.
  const [cfg, setCfg] = useState<PopupPromo | null>(null);
  const [s, setS] = useState(DEFAULT_LOYALTY_SETTINGS);

  useEffect(() => { getLoyaltySettings().then(setS); }, []);

  useEffect(() => {
    (async () => {
      try {
        const { data } = await supabase.from("popup_promo").select("*").limit(1).maybeSingle();
        if (data) setCfg(data as PopupPromo);
      } catch {
        // no settings → no popup
      }
    })();
  }, []);

  // Logged-out visitors get the signup popup instead; this one is for members.
  useEffect(() => {
    if (typeof window === "undefined" || !cfg?.enabled || !user) return;

    const seenKey = `deny_popup_seen_${user.id}`;
    if (localStorage.getItem(seenKey)) return;

    const timer = setTimeout(() => {
      setOpen(true);
      localStorage.setItem(seenKey, "true");
    }, Math.max(0, cfg.delay_seconds) * 1000);

    return () => clearTimeout(timer);
  }, [cfg?.enabled, cfg?.delay_seconds, user]);

  const dismiss = () => {
    if (typeof window !== "undefined" && user) localStorage.setItem(`deny_popup_seen_${user.id}`, "true");
    setOpen(false);
  };

  if (!cfg?.enabled) return null;

  const tiers = [
    { name: cfg.tier_1_label, color: "bg-white/10" },
    { name: cfg.tier_2_label, color: "bg-blue-500/20" },
    { name: cfg.tier_3_label, color: "bg-primary/20" },
    { name: cfg.tier_4_label, color: "bg-primary/40" },
  ];

  return (
    <AnimatePresence>
      {open && (
        <>
          {/* Backdrop */}
          <motion.div
            key="backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            onClick={dismiss}
            data-overlay
            className="fixed inset-0 z-[200] bg-black/70 backdrop-blur-sm"
          />

          {/* Modal */}
          <motion.div
            key="modal"
            initial={{ opacity: 0, y: 40, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.97 }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            className="fixed inset-0 z-[201] flex items-center justify-center p-4"
            style={{ pointerEvents: "none" }}
          >
            <div
              className="relative w-full max-w-lg border border-white/10 overflow-hidden"
              style={{ pointerEvents: "auto", backgroundColor: "#0a0a0a" }}
            >
              {/* Background */}
              {cfg.bg_type === "image" && cfg.bg_image_url ? (
                <>
                  <img {...responsiveImage(cfg.bg_image_url, { maxWidth: 1280, sizes: "(min-width: 512px) 512px, 100vw" })} alt="" decoding="async" className="absolute inset-0 w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-black/65" />
                </>
              ) : cfg.bg_type === "video" && cfg.bg_video_url ? (
                <>
                  <video
                    src={cfg.bg_video_url}
                    autoPlay
                    muted
                    loop
                    playsInline
                    className="absolute inset-0 w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-black/65" />
                </>
              ) : (
                <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.015)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.015)_1px,transparent_1px)] bg-[size:32px_32px] pointer-events-none" />
              )}

              {/* Close */}
              <button
                onClick={dismiss}
                className="absolute top-4 right-4 z-10 w-8 h-8 flex items-center justify-center border border-white/15 hover:border-white/40 text-white/50 hover:text-white transition-colors"
              >
                <X className="w-3.5 h-3.5" />
              </button>

              <div className="relative p-8 sm:p-10">
                {cfg.logo_url && (
                  <img src={thumbImage(cfg.logo_url, 480)} alt="" decoding="async" className="h-8 mb-6 object-contain object-left" />
                )}

                {/* Badge */}
                <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/5 px-3.5 py-1.5 mb-6">
                  <Trophy className="w-3 h-3 text-primary" />
                  <span className="text-[11px] font-medium tracking-[0.18em] uppercase text-white/75">{cfg.badge_text}</span>
                </div>

                <h2 className="text-display text-[clamp(1.75rem,4vw,3rem)] leading-[0.9] tracking-[-0.02em] uppercase mb-4">
                  {cfg.headline_line1}
                  <br />
                  <span className="text-transparent" style={{ WebkitTextStroke: "1px rgba(255,255,255,0.35)" }}>
                    {cfg.headline_line2}
                  </span>
                </h2>

                <p className="text-white/65 text-sm leading-relaxed mb-8 max-w-md">
                  {cfg.body_text}
                </p>

                {/* Rules row */}
                <div className="grid grid-cols-3 gap-3 mb-8">
                  {[
                    {
                      icon: ICON_MAP[cfg.rule_unlock_icon] ?? Lock,
                      label: cfg.rule_unlock_label,
                      value: `₹${s.entryThreshold.toLocaleString()}`,
                      sub: cfg.rule_unlock_sub,
                    },
                    {
                      icon: ICON_MAP[cfg.rule_earn_icon] ?? Zap,
                      label: cfg.rule_earn_label,
                      value: cfg.rule_earn_value,
                      sub: `per ₹${s.rupeesPerEarnedPoint}`,
                    },
                    {
                      icon: ICON_MAP[cfg.rule_redeem_icon] ?? Gift,
                      label: cfg.rule_redeem_label,
                      value: `₹${s.rupeesPerPoint}`,
                      sub: "per point",
                    },
                  ].map((item) => (
                    <div key={item.label} className="rounded-xl border border-white/10 bg-white/[0.03] p-3 text-center">
                      <item.icon className="w-4 h-4 text-primary mx-auto mb-2 opacity-80" />
                      <div className="text-[10px] font-medium tracking-[0.18em] uppercase text-white/45 mb-1">{item.label}</div>
                      <div className="text-display text-xl leading-none tabular-nums">{item.value}</div>
                      <div className="text-[11px] text-white/45 mt-1">{item.sub}</div>
                    </div>
                  ))}
                </div>

                {/* Tiers mini */}
                <div className="flex gap-1.5 mb-8">
                  {tiers.map((t) => (
                    <div key={t.name} className={`flex-1 ${t.color} rounded-lg border border-white/10 py-2 text-center`}>
                      <div className="text-[11px] font-medium tracking-[0.14em] uppercase text-white/70">{t.name}</div>
                    </div>
                  ))}
                </div>

                {/* CTAs */}
                <div className="flex gap-3">
                  <SiteLink
                    href={cfg.cta_primary_href}
                    onClick={dismiss}
                    className="cta cta-inverse rounded-full flex-1 bg-white text-black h-11 inline-flex items-center justify-center gap-2 text-xs tracking-[0.16em] uppercase font-semibold hover:bg-white/90 transition-colors"
                  >
                    {cfg.cta_primary_text}
                  </SiteLink>
                  <button
                    onClick={dismiss}
                    className="cta cta-light rounded-full border border-white/15 h-11 px-5 text-xs tracking-[0.14em] uppercase text-white/60 hover:text-white hover:border-white/40 transition-colors"
                  >
                    {cfg.cta_secondary_text}
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
