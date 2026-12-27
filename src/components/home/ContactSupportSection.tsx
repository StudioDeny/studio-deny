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

  const gridCols =
    cards.length === 3
      ? "md:grid-cols-3"
      : cards.length === 2
        ? "md:grid-cols-2"
        : "md:grid-cols-1";

  return (
    <section className="py-10 sm:py-14 px-3 sm:px-5 lg:px-6 bg-background">
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_1.35fr] gap-8 lg:gap-12 items-start">
        {/* Left: Editorial intro */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          viewport={{ once: true }}
          className="space-y-4 lg:sticky lg:top-[calc(var(--topbar-h)+24px)]"
        >
          <p className="text-[10.5px] font-medium uppercase tracking-[0.2em] text-zinc-400">
            Support
          </p>
          <h2
            className="type-h2 text-zinc-950 text-left"
            style={heading.color ? { color: heading.color } : undefined}
          >
            {heading.text}
          </h2>
          <p className="text-sm text-zinc-500 leading-relaxed max-w-sm">
            Questions about sizing, orders, or returns? Reach out directly and we&apos;ll get back to you quickly.
          </p>
          {isVenom ? (
            <div className="inline-block min-w-[200px]">
              <SymbioteButton
                onClick={() => navigate({ to: "/contact" })}
                className="w-full h-10 px-6 text-[11px] font-medium tracking-[0.12em] uppercase"
              >
                {cfg.cta_label || "Visit support page"}
              </SymbioteButton>
            </div>
          ) : (
            <Link
              to="/contact"
              className="inline-flex items-center justify-center rounded-full bg-zinc-950 text-white h-10 px-6 text-[11px] font-medium tracking-[0.12em] uppercase hover:bg-zinc-800 transition-colors"
            >
              {cfg.cta_label || "Visit support page"}
            </Link>
          )}
        </motion.div>

        {/* Right: Clean stacked contact cards */}
        <div className="flex flex-col gap-3">
          {cards.map((item, idx) => {
            const inner = (
              <div className="flex items-center justify-between gap-4 w-full">
                <div className="flex items-center gap-4 min-w-0">
                  <span className="size-10 rounded-full bg-white ring-1 ring-inset ring-black/[0.06] flex items-center justify-center text-zinc-800 shrink-0 group-hover:bg-zinc-950 group-hover:text-white group-hover:ring-zinc-950 transition-colors duration-250">
                    <item.icon className="size-4" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-[10px] font-medium uppercase tracking-[0.16em] text-zinc-400">
                      {item.label}
                    </div>
                    <div className="font-display font-medium text-sm sm:text-base tracking-[-0.01em] text-zinc-950 truncate mt-0.5 tabular-nums">
                      {item.kind === "whatsapp" ? "Chat on WhatsApp" : item.value}
                    </div>
                    <p className="text-xs text-zinc-500 mt-0.5 leading-snug">
                      {item.desc}
                    </p>
                  </div>
                </div>
                {item.href && (
                  <span className="hidden sm:inline-flex text-[10.5px] font-medium uppercase tracking-[0.12em] text-zinc-400 group-hover:text-zinc-950 transition-colors shrink-0">
                    Open
                  </span>
                )}
              </div>
            );

            return (
              <motion.div
                key={item.kind}
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1], delay: idx * 0.05 }}
                viewport={{ once: true }}
              >
                {item.href ? (
                  <a
                    href={item.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group block rounded-lg bg-foreground/[0.025] hover:bg-foreground/[0.045] ring-1 ring-inset ring-foreground/[0.08] p-5 sm:p-6 transition-colors duration-250"
                  >
                    {inner}
                  </a>
                ) : (
                  <div className="group rounded-lg bg-foreground/[0.025] ring-1 ring-inset ring-foreground/[0.08] p-5 sm:p-6">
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
