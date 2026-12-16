import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { supabase } from "@/lib/supabase";
import { useSectionHeading } from "@/lib/sectionHeadings";
import { EditorialHeading, EditorialSubheading } from "@/components/ui/EditorialHeading";

type NewsletterConfig = {
  cta_label: string;
  success_heading: string;
  success_body: string;
};

const DEFAULTS: NewsletterConfig = {
  cta_label: "GET EARLY ACCESS",
  success_heading: "✓ YOU'RE ON THE LIST",
  success_body: "We'll hit you first when the next drop goes live.",
};

function Form({ ctaLabel, successHeading, successBody }: { ctaLabel: string; successHeading: string; successBody: string }) {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "submitting" | "done">("idle");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !email.includes("@")) return;
    setStatus("submitting");
    setTimeout(() => setStatus("done"), 700);
  };

  if (status === "done") {
    return (
      <div className="mt-8 flex flex-col items-center gap-2">
        <div className="text-zinc-950 font-semibold text-xs tracking-[0.2em] uppercase">
          {successHeading}
        </div>
        <p className="text-zinc-500 text-xs">
          {successBody}
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="mt-8 flex items-center border-b border-black/15 focus-within:border-zinc-950 transition-colors pb-1 max-w-md mx-auto">
      <input
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="your@email.com"
        className="flex-1 bg-transparent py-2.5 pr-3 text-sm text-zinc-950 placeholder:text-zinc-400 focus:outline-none"
        required
      />
      <button
        type="submit"
        disabled={status === "submitting"}
        className="text-[11px] font-medium tracking-[0.16em] uppercase text-zinc-950 hover:text-zinc-500 disabled:opacity-40 whitespace-nowrap transition-colors py-1"
      >
        {status === "submitting" ? "…" : ctaLabel}
      </button>
    </form>
  );
}

import { useWebsiteSectionConfig } from "@/lib/websiteSections";

export function NewsletterSection() {
  const { config: cfg, isVisible: visible } = useWebsiteSectionConfig<NewsletterConfig>("newsletter", DEFAULTS);
  const heading = useSectionHeading("newsletter", "READY FOR THE NEXT DROP?");

  if (!visible) return null;

  return (
    <section id="cta-end" className="py-7 sm:py-9 border-t border-black/8 bg-background">
      <div className="max-w-[760px] mx-auto px-4 sm:px-8 lg:px-14 text-center flex flex-col items-center">
        <EditorialHeading className="type-h2" style={heading.color ? { color: heading.color } : undefined}>
          {heading.text}
        </EditorialHeading>
        <Form ctaLabel={cfg.cta_label} successHeading={cfg.success_heading} successBody={cfg.success_body} />
      </div>
    </section>
  );
}
