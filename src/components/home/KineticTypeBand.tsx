import { useRef } from "react";
import { motion, useScroll, useTransform, useReducedMotion } from "framer-motion";

const EASE = [0.22, 1, 0.36, 1] as const;

/**
 * Dual-row scroll-scrubbed typography band.
 * Moves purely on `transform` (GPU-only, zero layout shift).
 */
export function KineticTypeBand({
  topText = "Studio Deny  ·  Heavyweight Essentials  ·  New Season  ·",
  bottomText = "Crafted In India  ·  Limited Runs  ·  Everyday Uniform  ·",
}: {
  topText?: string;
  bottomText?: string;
}) {
  const ref = useRef<HTMLElement>(null);
  const reduceMotion = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });

  const xLeft = useTransform(scrollYProgress, [0, 1], reduceMotion ? ["0%", "0%"] : ["-4%", "6%"]);
  const xRight = useTransform(scrollYProgress, [0, 1], reduceMotion ? ["0%", "0%"] : ["6%", "-6%"]);

  return (
    <section
      ref={ref}
      aria-hidden="true"
      className="relative bg-background py-8 sm:py-12 overflow-x-clip select-none"
    >
      <div className="flex flex-col gap-1 sm:gap-2">
        <motion.div
          style={{ x: xLeft }}
          className="whitespace-nowrap will-change-transform font-display uppercase tracking-[0.02em] leading-[0.95] text-[clamp(2.25rem,7vw,6.2rem)] text-zinc-950/[0.08]"
        >
          {topText} {topText}
        </motion.div>
        <motion.div
          style={{ x: xRight }}
          className="whitespace-nowrap will-change-transform font-display uppercase tracking-[0.02em] leading-[0.95] text-[clamp(2.25rem,7vw,6.2rem)] text-zinc-950"
        >
          {bottomText} {bottomText}
        </motion.div>
      </div>
    </section>
  );
}

/**
 * Minimal masked word-by-word statement reveal.
 */
export function ManifestoReveal({
  text = "Heavyweight silhouettes, stripped back to the essentials. Designed for daily rotation.",
  eyebrow = "Studio Deny",
}: {
  text?: string;
  eyebrow?: string;
}) {
  const reduceMotion = useReducedMotion();
  const words = text.split(" ");

  return (
    <section className="bg-background px-3 sm:px-5 lg:px-6 py-10 sm:py-16">
      <div className="max-w-4xl">
        <p className="font-mono text-[10.5px] font-medium uppercase tracking-[0.2em] text-zinc-400 mb-3 sm:mb-4">
          {eyebrow}
        </p>
        <motion.h2
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: "some" }}
          className="font-display tracking-[0.02em] leading-[1.08] text-[clamp(1.6rem,4vw,3.4rem)] text-zinc-950 flex flex-wrap gap-x-[0.28em] gap-y-0.5"
        >
          {words.map((word, idx) => (
            <span key={`${word}-${idx}`} className="inline-block overflow-hidden pb-[0.06em]">
              <motion.span
                className="inline-block"
                variants={{
                  hidden: { opacity: 0, y: reduceMotion ? 0 : "105%" },
                  visible: {
                    opacity: 1,
                    y: "0%",
                    transition: {
                      duration: 0.6,
                      ease: EASE,
                      delay: Math.min(idx * 0.035, 0.45),
                    },
                  },
                }}
              >
                {word}
              </motion.span>
            </span>
          ))}
        </motion.h2>
      </div>
    </section>
  );
}
