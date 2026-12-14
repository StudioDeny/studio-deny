import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Link } from "@tanstack/react-router";
import { Plus, Minus, } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useSectionHeading } from "@/lib/sectionHeadings";
import { EditorialHeading } from "@/components/ui/EditorialHeading";

type FaqPreviewItem = { question: string; answer: string };
type FaqConfig = { view_all_label?: string };
const DEFAULTS: FaqConfig = { view_all_label: "VIEW ALL FAQS" };

const PREVIEW_LIMIT = 5;

import { useWebsiteSectionConfig } from "@/lib/websiteSections";

export function FaqSection() {
  const { config: cfg, isVisible: visible } = useWebsiteSectionConfig<FaqConfig>("faq", DEFAULTS);
  const [items, setItems] = useState<FaqPreviewItem[]>([]);
  const [open, setOpen] = useState<number | null>(0);
  const heading = useSectionHeading("faq", "WE'VE GOT ANSWERS.");

  useEffect(() => {
    supabase
      .from("faq_items")
      .select("question, answer")
      .eq("is_active", true)
      .order("position")
      .limit(PREVIEW_LIMIT)
      .then(({ data }) => { if (data) setItems(data); });
  }, []);

  if (!visible || items.length === 0) return null;

  return (
    <section className="py-12 sm:py-16 px-4 sm:px-8 lg:px-14 border-t border-black/8 bg-background">
      <div className="max-w-3xl mx-auto">
        <div className="mb-8 sm:mb-10 flex flex-col">
          <div className="text-[10px] font-medium tracking-[0.22em] uppercase text-zinc-400 mb-1.5">
            Support &amp; Answers
          </div>
          <EditorialHeading className="type-h2 text-left" style={heading.color ? { color: heading.color } : undefined}>
            {heading.text}
          </EditorialHeading>
        </div>

        <ul className="border-t border-border">
          {items.map((item, i) => {
            const isOpen = open === i;
            return (
              <li key={i} className="border-b border-border">
                <button
                  onClick={() => setOpen(isOpen ? null : i)}
                  className="w-full flex items-center justify-between gap-4 py-5 text-left hover:text-primary transition-colors"
                >
                  <span className="font-semibold">{item.question}</span>
                  {isOpen ? <Minus className="size-4 shrink-0" /> : <Plus className="size-4 shrink-0" />}
                </button>
                {isOpen && <p className="pb-5 text-muted-foreground leading-relaxed">{item.answer}</p>}
              </li>
            );
          })}
        </ul>

        <div className="mt-8 text-center">
          <Link
            to="/faq"
            className="inline-flex items-center gap-2 text-mono text-xs tracking-[0.2em] uppercase border-b border-foreground/40 pb-1 hover:border-primary hover:text-primary transition-colors"
          >
            {cfg.view_all_label ?? "VIEW ALL FAQS"}
          </Link>
        </div>
      </div>
    </section>
  );
}
