import { useRef } from "react";
import { motion, useInView, useScroll, useSpring, useTransform } from "framer-motion";

const SWISS_FONT = "'Helvetica Neue', 'Inter', system-ui, sans-serif";

export function EditorialStatement() {
  const sectionRef = useRef<HTMLElement>(null);
  const isInView = useInView(sectionRef, { once: true, amount: 0.15 });

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start end", "end start"],
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 90,
    damping: 28,
    mass: 0.5,
  });

  const parallaxY = useTransform(smoothProgress, [0, 1], [18, -18]);

  return (
    <section
      ref={sectionRef}
      aria-label="Never Deny to Wear"
      className="relative w-full bg-white text-black border-t border-black/10 px-4 sm:px-6 md:px-10 py-28 sm:py-36 lg:py-48"
    >
      <div className="w-full max-w-[1600px] mx-auto">
        <motion.div style={{ y: parallaxY }}>
          <motion.h2
            style={{ fontFamily: SWISS_FONT }}
            initial={{ opacity: 0, y: 18, letterSpacing: "0.01em" }}
            animate={
              isInView
                ? { opacity: 1, y: 0, letterSpacing: "-0.045em" }
                : { opacity: 0, y: 18, letterSpacing: "0.01em" }
            }
            transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
            className="text-[clamp(2.5rem,8.4vw,8.25rem)] font-bold leading-[1.08] text-black select-none"
          >
            Never Deny to Wear
          </motion.h2>
        </motion.div>
      </div>
    </section>
  );
}
