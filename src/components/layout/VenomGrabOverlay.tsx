import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { playVenomGrab, playVenomSwallow } from "@/lib/venomAudio";

type GrabParticle = {
  angle: number;
  dist: number;
  size: number;
};

type GrabJob = {
  id: number;
  imgUrl: string;
  sx: number;
  sy: number;
  sw: number;
  sh: number;
  tx: number;
  ty: number;
  cx: number;
  cy: number;
  startTime: number;
  duration: number;
  aggressive: boolean;
  absorbed: boolean;
  particles: GrabParticle[];
  onAbsorb: () => void;
};

type LaunchArgs = {
  imgUrl: string;
  onAbsorb: () => void;
};

type Listener = (args: LaunchArgs) => void;
const listeners = new Set<Listener>();

/** Find the currently visible shopping bag icon (desktop top bar or mobile bottom dock). */
function findVisibleCartButton(): HTMLElement | null {
  const buttons = document.querySelectorAll<HTMLElement>(
    'button[aria-label="Open bag"], button[aria-label="Bag"]',
  );
  for (const btn of Array.from(buttons)) {
    const r = btn.getBoundingClientRect();
    if (r.width > 0 && r.height > 0) return btn;
  }
  return null;
}

/** Locate the product image closest to the user's clicked Add to Cart button or active product. */
function findSourceImageRect(): { x: number; y: number; w: number; h: number } | null {
  const active = document.activeElement as HTMLElement | null;
  if (active) {
    const card = active.closest("a, article, li, [data-product-card], [role='dialog'], .fixed, section, .grid");
    const img = card?.querySelector<HTMLElement>("img");
    if (img) {
      const r = img.getBoundingClientRect();
      if (r.width > 20 && r.height > 20) {
        return { x: r.left, y: r.top, w: r.width, h: r.height };
      }
    }
    const ar = active.getBoundingClientRect();
    if (ar.width > 0 && ar.height > 0) {
      return { x: ar.left + ar.width / 2 - 42, y: ar.top - 90, w: 84, h: 105 };
    }
  }
  return null;
}

/**
 * Trigger a Venom symbiote product-grabbing flight toward the shopping bag.
 * Falls back immediately if reduced-motion is enabled or no target exists.
 */
export function launchVenomGrab(args: LaunchArgs) {
  if (
    typeof window === "undefined" ||
    document.documentElement.dataset.venomHidden === "true" ||
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ||
    listeners.size === 0
  ) {
    args.onAbsorb();
    return;
  }
  listeners.forEach((fn) => fn(args));
}

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const easeOutBack = (t: number) => {
  const c1 = 1.4;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
};
const easeInOutQuart = (t: number) =>
  t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2;
const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);

/** Draw a tapered symbiote strand with a wet silver reflection along its upper curve. */
function drawTaperedTether(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  cx: number,
  cy: number,
  x1: number,
  y1: number,
  baseW: number,
  tipW: number,
  glossAlpha: number,
) {
  const steps = 8;
  let px = x0;
  let py = y0;
  for (let s = 1; s <= steps; s++) {
    const u = s / steps;
    const m = 1 - u;
    const nx = m * m * x0 + 2 * m * u * cx + u * u * x1;
    const ny = m * m * y0 + 2 * m * u * cy + u * u * y1;
    // Thinner taut waist in the middle, flared at both ends
    const waist = 1 - Math.sin(u * Math.PI) * 0.42;
    const w = (baseW * (1 - u) + tipW * u) * waist;

    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(nx, ny);
    ctx.strokeStyle = "#030305";
    ctx.lineWidth = Math.max(1.2, w);
    ctx.stroke();

    if (glossAlpha > 0.02 && w > 2) {
      ctx.beginPath();
      ctx.moveTo(px - 1, py - 1);
      ctx.lineTo(nx - 1, ny - 1);
      ctx.strokeStyle = `rgba(240, 245, 255, ${glossAlpha.toFixed(2)})`;
      ctx.lineWidth = Math.max(0.8, w * 0.16);
      ctx.stroke();
    }
    px = nx;
    py = ny;
  }
}

export function VenomGrabOverlay() {
  const [hasJobs, setHasJobs] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const cloneLayerRef = useRef<HTMLDivElement>(null);
  const jobsRef = useRef<GrabJob[]>([]);
  const cloneElsRef = useRef<Map<number, HTMLImageElement>>(new Map());
  const rafRef = useRef<number>(0);

  useEffect(() => {
    const startLoop = () => {
      if (rafRef.current) return;
      const tick = (now: number) => {
        const canvas = canvasRef.current;
        const layer = cloneLayerRef.current;
        const jobs = jobsRef.current;

        if (jobs.length === 0) {
          if (canvas) {
            const ctx = canvas.getContext("2d");
            ctx?.clearRect(0, 0, canvas.width, canvas.height);
          }
          rafRef.current = 0;
          setHasJobs(false);
          return;
        }

        if (canvas && layer) {
          const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
          const cw = window.innerWidth;
          const ch = window.innerHeight;
          if (canvas.width !== Math.round(cw * dpr) || canvas.height !== Math.round(ch * dpr)) {
            canvas.width = Math.round(cw * dpr);
            canvas.height = Math.round(ch * dpr);
          }

          const ctx = canvas.getContext("2d");
          if (ctx) {
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            ctx.clearRect(0, 0, cw, ch);
            ctx.lineCap = "round";

            const remaining: GrabJob[] = [];

            for (let i = 0; i < jobs.length; i++) {
              const job = jobs[i];
              const p = clamp01((now - job.startTime) / job.duration);

              // Ensure cloned thumbnail element exists
              let imgEl = cloneElsRef.current.get(job.id);
              if (!imgEl) {
                imgEl = document.createElement("img");
                imgEl.src = job.imgUrl;
                imgEl.alt = "";
                imgEl.style.position = "fixed";
                imgEl.style.left = "0px";
                imgEl.style.top = "0px";
                imgEl.style.width = `${job.sw}px`;
                imgEl.style.height = `${job.sh}px`;
                imgEl.style.objectFit = "cover";
                imgEl.style.borderRadius = "10px";
                imgEl.style.pointerEvents = "none";
                imgEl.style.boxShadow = "0 16px 36px rgba(0,0,0,0.42)";
                imgEl.style.willChange = "transform, opacity";
                layer.appendChild(imgEl);
                cloneElsRef.current.set(job.id, imgEl);
              }

              // Stage 1 (0..0.36): tendrils wrap & lift (~550ms)
              // Stage 2 (0.36..0.82): taut pull across arc (~710ms)
              // Stage 3 (0.82..1.0): contraction & swallow (~280ms)
              let curX = job.sx;
              let curY = job.sy;
              let scale = 1;
              let rot = 0;
              let opacity = 1;

              if (p < 0.36) {
                const lp = easeOutBack(p / 0.36);
                curY = job.sy - lp * 18;
                scale = 1 + lp * 0.07;
                rot = -lp * 4;
              } else if (p < 0.82) {
                const tp = easeInOutQuart((p - 0.36) / 0.46);
                const m = 1 - tp;
                curX = m * m * job.sx + 2 * m * tp * job.cx + tp * tp * job.tx;
                curY = m * m * (job.sy - 18) + 2 * m * tp * job.cy + tp * tp * job.ty;
                scale = 1.07 - tp * 0.65;
                rot = -4 + Math.sin(tp * Math.PI) * 16;
              } else {
                const ap = (p - 0.82) / 0.18;
                curX = job.tx;
                curY = job.ty;
                scale = 0.42 * (1 - ap);
                rot = 10 * (1 - ap);
                opacity = 1 - ap;

                if (!job.absorbed) {
                  job.absorbed = true;
                  playVenomSwallow(job.aggressive);
                  job.onAbsorb();
                  const cartBtn = findVisibleCartButton();
                  cartBtn?.animate(
                    [
                      { transform: "scale(1)" },
                      { transform: "scale(1.32)" },
                      { transform: "scale(0.9)" },
                      { transform: "scale(1)" },
                    ],
                    { duration: 420, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
                  );
                }
              }

              imgEl.style.transform = `translate3d(${(curX - job.sw / 2).toFixed(1)}px, ${(curY - job.sh / 2).toFixed(1)}px, 0) scale(${scale.toFixed(3)}) rotate(${rot.toFixed(1)}deg)`;
              imgEl.style.opacity = opacity.toFixed(2);

              const curW = job.sw * scale;
              const curH = job.sh * scale;
              const strandCount = job.aggressive ? 6 : 3;

              if (p < 0.9) {
                // Shoot anchor tether to cart from p = 0.18..0.38, then reel taut until swallowed
                if (p > 0.18) {
                  const shootP = p < 0.38 ? easeOutCubic((p - 0.18) / 0.2) : 1;
                  const retractP = p > 0.8 ? (p - 0.8) / 0.1 : 0;
                  const endX = curX + (job.tx - curX) * shootP;
                  const endY = curY + (job.ty - curY) * shootP;
                  const startX = curX + (job.tx - curX) * retractP;
                  const startY = curY + (job.ty - curY) * retractP;
                  const wave = Math.sin(now * 0.015) * (1 - shootP * 0.5) * 20;
                  const tmx = (startX + endX) * 0.5 + wave;
                  const tmy = (startY + endY) * 0.5 - 22;

                  drawTaperedTether(
                    ctx,
                    startX,
                    startY,
                    tmx,
                    tmy,
                    endX,
                    endY,
                    job.aggressive ? 8.5 : 4.5,
                    job.aggressive ? 5.5 : 3,
                    job.aggressive ? 0.26 : 0.12,
                  );

                  // Secondary parallel tether for multi-strand pull
                  if (job.aggressive) {
                    drawTaperedTether(
                      ctx,
                      startX + 4,
                      startY + 4,
                      tmx - 14,
                      tmy + 16,
                      endX,
                      endY,
                      4.5,
                      3,
                      0.18,
                    );
                  }
                }

                // Organic coiling tentacles hugging & squeezing the product clone
                const wrapExt = p < 0.28 ? easeOutCubic(p / 0.28) : 1;
                for (let k = 0; k < strandCount; k++) {
                  const ang = (k / strandCount) * Math.PI * 2 + p * 2.6;
                  const ox = curX + Math.cos(ang + 2.2) * (curW * 0.58);
                  const oy = curY + Math.sin(ang + 2.2) * (curH * 0.58);
                  const tx = curX + Math.cos(ang) * (curW * 0.54) * wrapExt;
                  const ty = curY + Math.sin(ang) * (curH * 0.54) * wrapExt;
                  drawTaperedTether(
                    ctx,
                    ox,
                    oy,
                    curX + Math.cos(ang + 1.1) * (curW * 0.62),
                    curY + Math.sin(ang + 1.1) * (curH * 0.62),
                    tx,
                    ty,
                    (job.aggressive ? 5.5 : 3.2) * scale,
                    2 * scale,
                    job.aggressive ? 0.22 : 0.1,
                  );
                }
              }

              // Liquid absorption particles bursting into the cart icon
              if (p >= 0.78) {
                const pp = (p - 0.78) / 0.22;
                const spread = Math.sin(pp * Math.PI);
                for (let k = 0; k < job.particles.length; k++) {
                  const pt = job.particles[k];
                  const px = job.tx + Math.cos(pt.angle) * pt.dist * spread;
                  const py = job.ty + Math.sin(pt.angle) * pt.dist * spread;
                  ctx.beginPath();
                  ctx.arc(px, py, pt.size * (1 - pp * 0.7), 0, Math.PI * 2);
                  ctx.fillStyle = `rgba(5, 5, 8, ${(1 - pp).toFixed(2)})`;
                  ctx.fill();
                }
              }

              if (p < 1) {
                remaining.push(job);
              } else {
                imgEl.remove();
                cloneElsRef.current.delete(job.id);
              }
            }

            jobsRef.current = remaining;
          }
        }

        rafRef.current = requestAnimationFrame(tick);
      };

      rafRef.current = requestAnimationFrame(tick);
    };

    const onLaunch: Listener = ({ imgUrl, onAbsorb }) => {
      const cartBtn = findVisibleCartButton();
      const srcRect = findSourceImageRect();
      if (!cartBtn || !srcRect || !imgUrl) {
        onAbsorb();
        return;
      }

      const cr = cartBtn.getBoundingClientRect();
      const aggressive = document.documentElement.getAttribute("data-theme") === "venom";
      const sw = Math.min(92, Math.max(58, srcRect.w * 0.32));
      const sh = sw * 1.25;
      const sx = srcRect.x + srcRect.w / 2;
      const sy = srcRect.y + srcRect.h / 2;
      const tx = cr.left + cr.width / 2;
      const ty = cr.top + cr.height / 2;

      playVenomGrab(aggressive);

      const id = Date.now() + Math.floor(Math.random() * 1000);
      jobsRef.current.push({
        id,
        imgUrl,
        sx,
        sy,
        sw,
        sh,
        tx,
        ty,
        cx: (sx + tx) * 0.5 + (sx < tx ? -60 : 60),
        cy: Math.min(sy, ty) - 90,
        startTime: performance.now(),
        duration: 1520,
        aggressive,
        absorbed: false,
        particles: Array.from({ length: aggressive ? 14 : 6 }, (_, idx) => ({
          angle: (idx / (aggressive ? 14 : 6)) * Math.PI * 2,
          dist: 14 + (idx % 4) * 8,
          size: aggressive ? 3.2 : 2.2,
        })),
        onAbsorb,
      });

      setHasJobs(true);
      startLoop();
    };

    listeners.add(onLaunch);
    return () => {
      listeners.delete(onLaunch);
      cancelAnimationFrame(rafRef.current);
      cloneElsRef.current.forEach((el) => el.remove());
      cloneElsRef.current.clear();
    };
  }, []);

  if (typeof document === "undefined" || !hasJobs) return null;

  return createPortal(
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[9998] overflow-hidden">
      <div ref={cloneLayerRef} className="absolute inset-0" />
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />
    </div>,
    document.body,
  );
}
