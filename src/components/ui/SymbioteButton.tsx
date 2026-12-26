import { useEffect, useId, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from "react";

type Tendril = {
  id: number;
  baseX: number; // -1..1 normalized on button perimeter
  baseY: number;
  curX: number;
  curY: number;
  vx: number;
  vy: number;
  radius: number;
};

const TENDRIL_SEEDS: Array<[number, number, number]> = [
  [-0.78, -0.75, 11],
  [0.0, -0.95, 12],
  [0.78, -0.75, 11],
  [0.95, 0.0, 10],
  [0.78, 0.75, 11],
  [0.0, 0.95, 12],
  [-0.78, 0.75, 11],
  [-0.95, 0.0, 10],
];

/**
 * Native React + SVG-Gooey symbiote button with cursor-reaching liquid tendrils.
 * No external Framer imports or WebGL2 context limits; drops into any button layout.
 */
export function SymbioteButton({
  children,
  className = "",
  accentColor = "#0A0A0C",
  sheenColor = "rgba(220, 38, 38, 0.28)",
  disabled,
  onClick,
  type = "button",
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  children: ReactNode;
  accentColor?: string;
  sheenColor?: string;
}) {
  const filterId = `symbiote-goo-${useId().replace(/:/g, "")}`;
  const wrapRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const mouseRef = useRef<{ x: number; y: number; active: boolean }>({ x: 0, y: 0, active: false });
  const tendrilsRef = useRef<Tendril[]>(
    TENDRIL_SEEDS.map(([bx, by, r], id) => ({
      id,
      baseX: bx,
      baseY: by,
      curX: 0,
      curY: 0,
      vx: 0,
      vy: 0,
      radius: r,
    })),
  );
  const [hovered, setHovered] = useState(false);

  useEffect(() => {
    if (disabled) return;
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduce) return;

    let raf = 0;
    const PAD = 36;

    const onWindowMove = (e: PointerEvent) => {
      const el = wrapRef.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height / 2;
      const dx = e.clientX - cx;
      const dy = e.clientY - cy;
      const near = Math.abs(dx) < r.width / 2 + 110 && Math.abs(dy) < r.height / 2 + 95;
      mouseRef.current = { x: e.clientX - r.left, y: e.clientY - r.top, active: near };
      if (near && !raf) raf = requestAnimationFrame(step);
    };

    const step = () => {
      raf = 0;
      const el = wrapRef.current;
      const svg = svgRef.current;
      const btn = btnRef.current;
      if (!el || !svg) return;

      const w = el.offsetWidth;
      const h = el.offsetHeight;
      if (!w || !h) return;

      const m = mouseRef.current;
      let moving = false;

      // Subtle magnetic button pull toward cursor
      if (btn) {
        if (m.active) {
          const pullX = Math.max(-4, Math.min(4, (m.x - w / 2) * 0.04));
          const pullY = Math.max(-3, Math.min(3, (m.y - h / 2) * 0.05));
          btn.style.transform = `translate3d(${pullX.toFixed(1)}px, ${pullY.toFixed(1)}px, 0)`;
        } else {
          btn.style.transform = "translate3d(0px, 0px, 0)";
        }
      }

      const nodes = svg.querySelectorAll<SVGCircleElement>("[data-tendril]");
      const stems = svg.querySelectorAll<SVGPathElement>("[data-stem]");

      for (let i = 0; i < tendrilsRef.current.length; i++) {
        const td = tendrilsRef.current[i];
        const anchorX = PAD + w / 2 + td.baseX * (w * 0.44);
        const anchorY = PAD + h / 2 + td.baseY * (h * 0.44);

        let targetX = anchorX;
        let targetY = anchorY;

        if (m.active) {
          const mx = PAD + m.x;
          const my = PAD + m.y;
          const dx = mx - anchorX;
          const dy = my - anchorY;
          const dist = Math.hypot(dx, dy);
          if (dist < 130 && dist > 1) {
            const strength = Math.pow(1 - dist / 130, 1.35) * 32;
            targetX = anchorX + (dx / dist) * strength;
            targetY = anchorY + (dy / dist) * strength;
          }
        }

        if (td.curX === 0 && td.curY === 0) {
          td.curX = anchorX;
          td.curY = anchorY;
        }

        td.vx = (td.vx + (targetX - td.curX) * 0.22) * 0.72;
        td.vy = (td.vy + (targetY - td.curY) * 0.22) * 0.72;
        td.curX += td.vx;
        td.curY += td.vy;

        if (Math.abs(td.vx) > 0.05 || Math.abs(td.vy) > 0.05 || Math.abs(targetX - td.curX) > 0.2) {
          moving = true;
        }

        const circle = nodes[i];
        if (circle) {
          circle.setAttribute("cx", td.curX.toFixed(1));
          circle.setAttribute("cy", td.curY.toFixed(1));
        }
        const stem = stems[i];
        if (stem) {
          stem.setAttribute(
            "d",
            `M${anchorX.toFixed(1)},${anchorY.toFixed(1)} L${td.curX.toFixed(1)},${td.curY.toFixed(1)}`,
          );
        }
      }

      if (moving || m.active) {
        raf = requestAnimationFrame(step);
      }
    };

    window.addEventListener("pointermove", onWindowMove, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onWindowMove);
    };
  }, [disabled]);

  return (
    <div
      ref={wrapRef}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className="relative inline-flex items-center justify-center w-full"
    >
      {/* Gooey liquid-tendril SVG layer */}
      <svg
        ref={svgRef}
        aria-hidden="true"
        className="pointer-events-none absolute -inset-[36px] w-[calc(100%+72px)] h-[calc(100%+72px)] overflow-visible z-0"
      >
        <defs>
          <filter id={filterId}>
            <feGaussianBlur in="SourceGraphic" stdDeviation="5.5" result="blur" />
            <feColorMatrix
              in="blur"
              mode="matrix"
              values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -9"
              result="goo"
            />
            <feComposite in="SourceGraphic" in2="goo" operator="atop" />
          </filter>
        </defs>
        <g filter={`url(#${filterId})`}>
          {/* Base pill body in the goo filter */}
          <rect
            x="36"
            y="36"
            width="calc(100% - 72px)"
            height="calc(100% - 72px)"
            rx="999"
            fill={accentColor}
          />
          {TENDRIL_SEEDS.map(([, , r], i) => (
            <g key={i}>
              <path
                data-stem
                d="M0,0 L0,0"
                stroke={accentColor}
                strokeWidth={r * 0.9}
                strokeLinecap="round"
              />
              <circle data-tendril cx="0" cy="0" r={r * 0.68} fill={accentColor} />
            </g>
          ))}
        </g>
      </svg>

      {/* Interactive foreground button */}
      <button
        ref={btnRef}
        type={type}
        disabled={disabled}
        onClick={onClick}
        style={{
          background: hovered
            ? `radial-gradient(circle at 50% 35%, ${sheenColor}, ${accentColor} 72%)`
            : accentColor,
        }}
        className={`relative z-10 inline-flex items-center justify-center rounded-full border border-white/15 text-white shadow-[0_12px_28px_-10px_rgba(0,0,0,0.65)] transition-[box-shadow,border-color] duration-200 hover:border-red-500/50 ${className}`}
        {...rest}
      >
        {children}
      </button>
    </div>
  );
}
