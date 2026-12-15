import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Link } from "@tanstack/react-router";
import { EnvelopeSimple as Mail, Clock, ArrowUpRight } from "@phosphor-icons/react";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";
import { useSectionHeading } from "@/lib/sectionHeadings";
import { getBrandSettings, whatsappHref } from "@/lib/brand";
import { useWebsiteSectionConfig } from "@/lib/websiteSections";

// Admin → Settings (contact email, WhatsApp, support hours).
type ContactSupport = { enabled: boolean; email: string; whatsapp: string | null; hours: string };

type ContactCard = { label: string; desc: string };
const DEFAULT_CARDS: ContactCard[] = [
  { label: "EMAIL US", desc: "For order issues, returns & general queries" },
  { label: "WHATSAPP", desc: "Quick help via WhatsApp chat" },
  { label: "HOURS", desc: "Response within 24 hours" },
];
type ContactSupportCfg = { cards: ContactCard[]; cta_label: string };

export function ContactSupportSection() {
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

  const gridCols =
    cards.length === 3
      ? "md:grid-cols-3"
      : cards.length === 2
        ? "md:grid-cols-2"
        : "md:grid-cols-1";

  return (
    <section className="py-12 sm:py-16 px-4 sm:px-8 lg:px-14 border-t border-black/8 bg-background">
      <div className="max-w-[1680px] mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          viewport={{ once: true }}
          className="flex flex-wrap items-end justify-between gap-4 mb-7 sm:mb-9"
        >
          <h2
            className="type-h2 text-zinc-950 text-left"
            style={heading.color ? { color: heading.color } : undefined}
          >
            {heading.text}
          </h2>

          <Link
            to="/contact"
            className="group inline-flex items-center gap-2 rounded-full border border-black/12 bg-white/80 backdrop-blur-md px-5 h-10 text-[11px] font-medium tracking-[0.14em] uppercase text-zinc-900 hover:bg-zinc-950 hover:text-white hover:border-zinc-950 transition-all duration-200"
          >
            <span>{cfg.cta_label}</span>
            <ArrowUpRight className="size-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </Link>
        </motion.div>

        <div className={`grid grid-cols-1 ${gridCols} gap-px bg-black/8 rounded-2xl overflow-hidden border border-black/8 shadow-2xs`}>
          {cards.map((item, idx) => (
            <motion.div
              key={item.kind}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1], delay: idx * 0.06 }}
              viewport={{ once: true }}
              className="group relative bg-[#FAFAFB] hover:bg-white transition-colors duration-300 p-6 sm:p-8 lg:p-9 flex flex-col justify-between gap-8 min-h-[180px]"
            >
              <div className="flex items-center justify-between gap-4">
                <span className="text-[10.5px] font-medium tracking-[0.18em] uppercase text-zinc-400">
                  {item.label}
                </span>
                <span className="size-9 rounded-full bg-black/[0.04] border border-black/[0.06] flex items-center justify-center text-zinc-700 group-hover:bg-zinc-950 group-hover:text-white group-hover:border-zinc-950 transition-colors duration-300">
                  <item.icon className="size-4" />
                </span>
              </div>

              <div className="space-y-2">
                {item.kind === "whatsapp" && item.href ? (
                  <a
                    href={item.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-full bg-[#16a34a] hover:bg-[#15803d] text-white px-4 h-9 text-[11px] font-medium tracking-[0.14em] uppercase transition-colors shadow-2xs"
                  >
                    <WhatsAppIcon className="size-3.5" />
                    <span>Chat on WhatsApp</span>
                    <ArrowUpRight className="size-3.5 opacity-80" />
                  </a>
                ) : item.href ? (
                  <a
                    href={item.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group/link inline-flex items-center gap-1.5 text-base sm:text-lg font-medium tracking-[-0.015em] text-zinc-950 hover:text-zinc-600 transition-colors break-all"
                  >
                    <span>{item.value}</span>
                    <ArrowUpRight className="size-4 shrink-0 text-zinc-400 group-hover/link:text-zinc-950 group-hover/link:translate-x-0.5 group-hover/link:-translate-y-0.5 transition-all" />
                  </a>
                ) : (
                  <p className="text-base sm:text-lg font-medium tracking-[-0.015em] text-zinc-950 tabular-nums">
                    {item.value}
                  </p>
                )}

                <p className="text-xs sm:text-[13px] text-zinc-500 leading-relaxed max-w-xs">
                  {item.desc}
                </p>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
