import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Link } from "@tanstack/react-router";
import { ArrowRight, Mail, Clock } from "lucide-react";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";
import { useSectionHeading } from "@/lib/sectionHeadings";
import { getBrandSettings, whatsappHref } from "@/lib/brand";

// Admin → Settings (contact email, WhatsApp, support hours).
type ContactSupport = { enabled: boolean; email: string; whatsapp: string | null; hours: string };

type ContactCard = { label: string; desc: string };
const DEFAULT_CARDS: ContactCard[] = [
  { label: "EMAIL US", desc: "For order issues, returns & general queries" },
  { label: "WHATSAPP", desc: "Quick help via WhatsApp chat" },
  { label: "HOURS", desc: "Response within 24 hours" },
];
type ContactSupportCfg = { cards: ContactCard[]; cta_label: string };

import { useWebsiteSectionConfig } from "@/lib/websiteSections";

export function ContactSupportSection() {
  const [contact, setContact] = useState<ContactSupport | null>(null);
  const { config: cfg, isVisible: visible } = useWebsiteSectionConfig<ContactSupportCfg>("contact_support", { cards: DEFAULT_CARDS, cta_label: "VISIT SUPPORT PAGE" });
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
    { icon: Mail, value: contact.email, href: contact.email ? `mailto:${contact.email}` : null, button: null },
    { icon: WhatsAppIcon, value: "", href: contact.whatsapp, button: "CHAT ON WHATSAPP" },
    { icon: Clock, value: contact.hours, href: null, button: null },
  ]
    .map((item, idx) => ({ ...item, label: cfg.cards[idx]?.label ?? DEFAULT_CARDS[idx].label, desc: cfg.cards[idx]?.desc ?? DEFAULT_CARDS[idx].desc }))
    .filter((item) => item.value || item.href);

  return (
    <section className="py-16 sm:py-24 px-4 sm:px-8 lg:px-14 border-t border-black/8 bg-[#E2E2E4]">
      <div className="max-w-[1280px] mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          viewport={{ once: true }}
          className="mb-10 sm:mb-12 text-center max-w-xl mx-auto"
        >
          <div className="text-mono text-[10px] tracking-[0.28em] uppercase text-zinc-500 mb-2">
            {heading.eyebrow || "CUSTOMER CARE"}
          </div>
          <h2
            className="font-medium tracking-[-0.025em] text-zinc-950 uppercase"
            style={{ fontSize: "clamp(1.75rem, 3vw, 2.5rem)", lineHeight: 1.08, ...(heading.color ? { color: heading.color } : {}) }}
          >
            {heading.text}
          </h2>
        </motion.div>

        <div className={`grid grid-cols-1 ${cards.length === 3 ? "sm:grid-cols-3" : cards.length === 2 ? "sm:grid-cols-2 max-w-3xl mx-auto" : "max-w-md mx-auto"} gap-4 sm:gap-5 mb-10`}>
          {cards.map((item, idx) => (
            <motion.div
              key={idx}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1], delay: idx * 0.08 }}
              viewport={{ once: true }}
              className="rounded-2xl bg-white/85 backdrop-blur-md border border-black/8 p-7 sm:p-8 shadow-2xs flex flex-col items-center text-center gap-4 hover:bg-white transition-colors duration-300"
            >
              <div className="size-11 rounded-full bg-black/[0.04] border border-black/8 flex items-center justify-center">
                <item.icon className="size-4 text-zinc-800" strokeWidth={1.75} />
              </div>
              <div className="space-y-1.5">
                <div className="text-mono text-[10px] tracking-[0.22em] uppercase text-zinc-400">
                  {item.label}
                </div>
                {item.button && item.href ? (
                  <div className="pt-1 pb-0.5">
                    <a
                      href={item.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-2 rounded-full bg-[#22c55e] hover:bg-[#16a34a] text-white px-5 h-9 text-mono text-[10px] font-medium tracking-[0.16em] uppercase transition-colors shadow-2xs"
                    >
                      <WhatsAppIcon className="size-3.5" /> {item.button}
                    </a>
                  </div>
                ) : item.href ? (
                  <a
                    href={item.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm sm:text-[15px] font-medium text-zinc-950 hover:text-zinc-600 transition-colors block"
                  >
                    {item.value}
                  </a>
                ) : (
                  <p className="text-sm sm:text-[15px] font-medium text-zinc-950">{item.value}</p>
                )}
                <p className="text-zinc-500 text-xs leading-relaxed">{item.desc}</p>
              </div>
            </motion.div>
          ))}
        </div>

        <div className="text-center">
          <Link
            to="/contact"
            className="inline-flex items-center gap-2 px-8 h-12 rounded-full bg-zinc-950 text-white hover:bg-zinc-800 text-xs font-medium tracking-[0.18em] uppercase text-mono transition-colors shadow-xs group"
          >
            {cfg.cta_label} <ArrowRight className="size-3.5 group-hover:translate-x-0.5 transition-transform" />
          </Link>
        </div>
      </div>
    </section>
  );
}
