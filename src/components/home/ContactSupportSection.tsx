import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Link, useNavigate } from "@tanstack/react-router";
import { EnvelopeSimple as Mail, Clock } from "@phosphor-icons/react";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";
import { useSectionHeading } from "@/lib/sectionHeadings";
import { getBrandSettings, whatsappHref } from "@/lib/brand";
import { useWebsiteSectionConfig } from "@/lib/websiteSections";
import { useVenomTheme } from "@/context/VenomThemeContext";
import { SymbioteButton } from "@/components/ui/SymbioteButton";

// Admin → Settings (contact email, WhatsApp, support hours).
type ContactSupport = { enabled: boolean; email: string; whatsapp: string | null; hours: string };

type ContactCard = { label: string; desc: string };
const DEFAULT_CARDS: ContactCard[] = [
  { label: "EMAIL US", desc: "For order issues, returns & general queries" },
  { label: "WHATSAPP", desc: "Quick help via WhatsApp chat" },
  { label: "HOURS", desc: "Response within 24 hours" },
];
type ContactSupportCfg = { cards: ContactCard[]; cta_label: string };

const SWISS_FONT = "'Helvetica Neue', 'Inter', system-ui, sans-serif";

export function ContactSupportSection() {
  const { isVenom } = useVenomTheme();
  const navigate = useNavigate();
  const [contact, setContact] = useState<ContactSupport | null>(null);
  const { config: cfg, isVisible: visible } = useWebsiteSectionConfig<ContactSupportCfg>("contact_support", {
    cards: DEFAULT_CARDS,
    cta_label: "VISIT SUPPORT PAGE",
  });
  const heading = useSectionHeading("contact_support", "CONTACT SUPPORT");

  useEffect(() => {
    getBrandSettings().then((b) => {
      setContact({
        enabled: b.support_enabled ?? true,
        email: b.contact_email?.trim() ?? "",
        whatsapp: whatsappHref(b.social_whatsapp),
        hours: b.support_hours?.trim() ?? "",
      });
    });
  }, []);

  if (!visible || !contact?.enabled) return null;

  const cards = [
    { kind: "email" as const, icon: Mail, value: contact.email, href: contact.email ? `mailto:${contact.email}` : null },
    { kind: "whatsapp" as const, icon: WhatsAppIcon, value: "WhatsApp Concierge", href: contact.whatsapp },
    { kind: "hours" as const, icon: Clock, value: contact.hours, href: null },
  ]
    .map((item, idx) => ({
      ...item,
      label: cfg.cards[idx]?.label ?? DEFAULT_CARDS[idx].label,
      desc: cfg.cards[idx]?.desc ?? DEFAULT_CARDS[idx].desc,
    }))
    .filter((item) => (item.kind === "whatsapp" ? Boolean(item.href) : Boolean(item.value || item.href)));

  return (
    <section
      style={{ fontFamily: SWISS_FONT }}
      className="py-14 sm:py-20 px-4 sm:px-6 md:px-10 bg-white text-black border-t border-black/10"
    >
      <div className="max-w-[1600px] mx-auto grid grid-cols-1 lg:grid-cols-[1fr_1.4fr] gap-10 lg:gap-16 items-start">
        {/* Left: Editorial intro */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          viewport={{ once: true }}
          className="space-y-4 lg:sticky lg:top-10"
        >
          <p className="font-mono text-[10px] font-medium uppercase tracking-[0.22em] text-black/45">
            Support
          </p>
          <h2
            className="text-2xl sm:text-3xl font-bold tracking-[-0.035em] leading-[1.05] text-black text-left"
            style={heading.color ? { color: heading.color } : undefined}
          >
            {heading.text}
          </h2>
          <p className="text-[13px] text-black/55 leading-relaxed max-w-sm tracking-[-0.01em]">
            Questions about sizing, orders, or returns? Reach out directly and we&apos;ll get back to you quickly.
          </p>
          <div className="pt-2">
            {isVenom ? (
              <div className="inline-block min-w-[200px]">
                <SymbioteButton
                  onClick={() => navigate({ to: "/contact" })}
                  className="w-full h-10 px-6 rounded-none font-mono text-[10.5px] font-medium tracking-[0.16em] uppercase"
                >
                  {cfg.cta_label || "Visit support page"}
                </SymbioteButton>
              </div>
            ) : (
              <Link
                to="/contact"
                className="group inline-flex items-center gap-2 rounded-none bg-black text-white h-10 px-6 font-mono text-[10.5px] font-medium tracking-[0.16em] uppercase hover:bg-black/85 transition-colors"
              >
                <span>{cfg.cta_label || "Visit support page"}</span>
                <span aria-hidden className="transition-transform duration-200 group-hover:translate-x-1">→</span>
              </Link>
            )}
          </div>
        </motion.div>

        {/* Right: Sharp Hairline-Divided Contact Rows with Editorial Sweep Hover */}
        <div className="border-t border-b border-black/10 divide-y divide-black/10">
          {cards.map((item, idx) => {
            const interactive = Boolean(item.href);
            const inner = (
              <div className="relative z-10 flex items-center justify-between gap-4 w-full">
                <div className="flex items-start gap-4 min-w-0">
                  <span
                    className={`mt-0.5 transition-colors duration-300 shrink-0 ${
                      interactive ? "text-black/60 group-hover:text-white" : "text-black/60"
                    }`}
                  >
                    <item.icon className="size-4" />
                  </span>
                  <div className="min-w-0">
                    <div
                      className={`font-mono text-[10px] font-medium uppercase tracking-[0.18em] transition-colors duration-300 ${
                        interactive ? "text-black/45 group-hover:text-white/60" : "text-black/45"
                      }`}
                    >
                      {item.label}
                    </div>
                    <div
                      className={`font-medium text-[15px] sm:text-base tracking-[-0.015em] truncate mt-1 tabular-nums transition-all duration-300 ${
                        interactive ? "text-black group-hover:text-white group-hover:translate-x-1" : "text-black"
                      }`}
                    >
                      {item.kind === "whatsapp" ? "Chat on WhatsApp" : item.value}
                    </div>
                    <p
                      className={`text-[12px] mt-0.5 leading-snug transition-colors duration-300 ${
                        interactive ? "text-black/50 group-hover:text-white/70" : "text-black/50"
                      }`}
                    >
                      {item.desc}
                    </p>
                  </div>
                </div>
                {item.href && (
                  <span className="font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-black/45 group-hover:text-white group-hover:translate-x-1 transition-all duration-300 shrink-0">
                    Open →
                  </span>
                )}
              </div>
            );

            return (
              <motion.div
                key={item.kind}
                initial={{ opacity: 0, y: 10 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1], delay: idx * 0.05 }}
                viewport={{ once: true }}
              >
                {item.href ? (
                  <a
                    href={item.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group relative overflow-hidden block py-5 sm:py-6 px-3 -mx-3"
                  >
                    <span
                      aria-hidden
                      className="pointer-events-none absolute inset-0 bg-black origin-left scale-x-0 group-hover:scale-x-100 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
                    />
                    {inner}
                  </a>
                ) : (
                  <div className="py-5 sm:py-6 px-3 -mx-3">
                    {inner}
                  </div>
                )}
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
