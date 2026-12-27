import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { useLocation } from "@tanstack/react-router";
import { useReducedMotion } from "framer-motion";
import { playVenomConsume, playVenomRetreat } from "@/lib/venomAudio";
import { supabase } from "@/lib/supabase";

const STORAGE_KEY = "sd-theme";
const HIDE_VENOM_KEY = "sd-hide-venom";

type VenomThemeContextValue = {
  isVenom: boolean;
  isAnimating: boolean;
  venomHidden: boolean;
  setVenomHidden: (hidden: boolean) => void;
  toggleVenom: (originEl?: HTMLElement | null) => void;
};

const VenomThemeContext = createContext<VenomThemeContextValue>({
  isVenom: false,
  isAnimating: false,
  venomHidden: true,
  setVenomHidden: () => {},
  toggleVenom: () => {},
});

export function useVenomTheme() {
  return useContext(VenomThemeContext);
}

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

const VERT_SRC = `
attribute vec2 a_pos;
varying vec2 v_uv;
void main() {
  v_uv = a_pos * 0.5 + 0.5;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`;

const FRAG_SRC = `
precision highp float;
varying vec2 v_uv;

uniform vec2 u_res;
uniform vec2 u_origin;
uniform float u_progress;
uniform float u_time;
uniform float u_alpha;
uniform float u_seed;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21) + u_seed);
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = hash(i);
  float b = hash(i + vec2(1.0, 0.0));
  float c = hash(i + vec2(0.0, 1.0));
  float d = hash(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
  for (int i = 0; i < 4; i++) {
    v += a * noise(p);
    p = rot * p * 2.03 + vec2(1.7, 9.2);
    a *= 0.5;
  }
  return v;
}

vec2 hash2(vec2 p) {
  p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3))) + u_seed;
  return fract(sin(p) * 43758.5453);
}

// Cellular Voronoi border distance (F2 - F1) for razor-sharp symbiote web veins
float voronoiEdge(vec2 x, float t) {
  vec2 n = floor(x);
  vec2 f = fract(x);
  float d1 = 8.0;
  float d2 = 8.0;
  for (int j = -1; j <= 1; j++) {
    for (int i = -1; i <= 1; i++) {
      vec2 g = vec2(float(i), float(j));
      vec2 o = hash2(n + g);
      o = 0.5 + 0.45 * sin(t * 1.4 + 6.2831 * o);
      vec2 r = g + o - f;
      float d = dot(r, r);
      if (d < d1) {
        d2 = d1;
        d1 = d;
      } else if (d < d2) {
        d2 = d;
      }
    }
  }
  return sqrt(d2) - sqrt(d1);
}

float symbioteHeight(vec2 uv, vec2 originUv, float prog, float t) {
  float aspect = u_res.x / max(u_res.y, 1.0);
  vec2 p = (uv - originUv) * vec2(aspect, 1.0);
  float dist = length(p);

  // Smooth liquid-ink warp along the leading edge (no noisy Voronoi clutter)
  vec2 q = vec2(
    fbm(p * 2.2 + vec2(t * 0.45, -t * 0.25)),
    fbm(p * 2.2 + vec2(-t * 0.3, t * 0.4) + vec2(3.7, 1.9))
  );
  vec2 warped = p + (q - 0.5) * 0.18;

  // Sleek organic tendril fingers along the advancing liquid front
  float ang = atan(warped.y, warped.x);
  float fingers = sin(ang * 6.0 + q.x * 3.8) * 0.11 + cos(ang * 11.0 - q.y * 4.2) * 0.05;

  float maxDist = length(vec2(aspect, 1.0)) * 1.12;
  float front = prog * maxDist * 1.18;
  return (front - dist) + fingers * (1.0 - smoothstep(0.65, 0.98, prog)) + (q.x - 0.5) * 0.12;
}

void main() {
  float h = symbioteHeight(v_uv, u_origin, u_progress, u_time);
  float mask = smoothstep(0.0, 0.045, h);
  if (mask <= 0.002) {
    gl_FragColor = vec4(0.0);
    return;
  }

  // Screen-space surface normal for wet obsidian specular reflections
  float eps = 2.0 / max(u_res.y, 1.0);
  float hx = symbioteHeight(v_uv + vec2(eps, 0.0), u_origin, u_progress, u_time);
  float hy = symbioteHeight(v_uv + vec2(0.0, eps), u_origin, u_progress, u_time);
  vec3 N = normalize(vec3((h - hx) * 14.0, (h - hy) * 14.0, 1.0));

  vec3 V = vec3(0.0, 0.0, 1.0);
  vec3 L1 = normalize(vec3(-0.45, 0.72, 0.52));
  vec3 L2 = normalize(vec3(0.62, -0.35, 0.68));
  vec3 H1 = normalize(L1 + V);
  vec3 H2 = normalize(L2 + V);

  float spec1 = pow(max(dot(N, H1), 0.0), 42.0) * 0.52;
  float spec2 = pow(max(dot(N, H2), 0.0), 22.0) * 0.22;
  float fresnel = pow(1.0 - max(N.z, 0.0), 3.2) * 0.24;

  // Fade specular out as the full membrane settles into flat #070708 dark mode
  float settle = 1.0 - smoothstep(0.76, 0.98, u_progress);
  vec3 baseCol = vec3(0.02, 0.02, 0.024);
  vec3 wetShine = vec3(0.86, 0.91, 1.0) * (spec1 + spec2 + fresnel) * (0.25 + 0.75 * settle);

  gl_FragColor = vec4((baseCol + wetShine) * mask * u_alpha, mask * u_alpha);
}
`;

function compileShader(gl: WebGLRenderingContext, type: number, src: string): WebGLShader | null {
  const s = gl.createShader(type);
  if (!s) return null;
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    gl.deleteShader(s);
    return null;
  }
  return s;
}

export function VenomThemeProvider({ children }: { children: ReactNode }) {
  const [isVenom, setIsVenom] = useState(false);
  const [isAnimating, setIsAnimating] = useState(false);
  const [showTakeover, setShowTakeover] = useState(false);
  const [venomHidden, setVenomHiddenState] = useState<boolean>(() => {
    if (typeof window === "undefined") return true;
    const saved = localStorage.getItem(HIDE_VENOM_KEY);
    return saved === null ? true : saved === "true";
  });
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number>(0);
  const reduceMotion = useReducedMotion();
  void useLocation;

  const setVenomHidden = useCallback((hidden: boolean) => {
    setVenomHiddenState(hidden);
    if (typeof window !== "undefined") {
      localStorage.setItem(HIDE_VENOM_KEY, String(hidden));
      document.documentElement.dataset.venomHidden = String(hidden);
    }
    if (hidden) {
      document.documentElement.removeAttribute("data-theme");
      setIsVenom(false);
      setShowTakeover(false);
    }
  }, []);

  useEffect(() => {
    document.documentElement.dataset.venomHidden = String(venomHidden);
    if (venomHidden) {
      document.documentElement.removeAttribute("data-theme");
      setIsVenom(false);
    } else if (localStorage.getItem(STORAGE_KEY) === "venom") {
      document.documentElement.setAttribute("data-theme", "venom");
      setIsVenom(true);
    }
  }, [venomHidden]);

  // Sync admin's Hide Venom Features setting from Supabase website_sections (hero config)
  useEffect(() => {
    supabase
      .from("website_sections")
      .select("config")
      .eq("page_slug", "home")
      .eq("section_type", "hero")
      .maybeSingle()
      .then(({ data }) => {
        const cfg = data?.config as { hide_venom_features?: boolean } | null | undefined;
        if (typeof cfg?.hide_venom_features === "boolean") {
          setVenomHidden(cfg.hide_venom_features);
        }
      });
    return () => {
      cancelAnimationFrame(rafRef.current);
      document.documentElement.style.overflow = "";
      document.body.style.transform = "";
    };
  }, [setVenomHidden]);

  const applyTheme = useCallback((dark: boolean) => {
    if (dark) {
      document.documentElement.setAttribute("data-theme", "venom");
      localStorage.setItem(STORAGE_KEY, "venom");
    } else {
      document.documentElement.removeAttribute("data-theme");
      localStorage.setItem(STORAGE_KEY, "light");
    }
    setIsVenom(dark);
  }, []);

  const toggleVenom = useCallback(
    (originEl?: HTMLElement | null) => {
      if (isAnimating) return;
      const nextDark = !isVenom;

      if (reduceMotion) {
        applyTheme(nextDark);
        return;
      }

      if (nextDark) playVenomConsume();
      else playVenomRetreat();

      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const rect = originEl?.getBoundingClientRect();
      const ox = rect ? (rect.left + rect.width / 2) / vw : (vw - 60) / vw;
      const oy = rect ? 1 - (rect.top + rect.height / 2) / vh : 1 - 30 / vh;
      const seed = (Date.now() % 997) * 0.01;

      const prevOverflow = document.documentElement.style.overflow;
      document.documentElement.style.overflow = "hidden";

      setIsAnimating(true);
      setShowTakeover(true);

      const duration = nextDark ? 1350 : 1150;
      let switched = false;
      const start = performance.now();

      let gl: WebGLRenderingContext | null = null;
      let program: WebGLProgram | null = null;
      let uRes: WebGLUniformLocation | null = null;
      let uOrigin: WebGLUniformLocation | null = null;
      let uProgress: WebGLUniformLocation | null = null;
      let uTime: WebGLUniformLocation | null = null;
      let uAlpha: WebGLUniformLocation | null = null;
      let uSeed: WebGLUniformLocation | null = null;
      let glFailed = false;

      const initGL = (canvas: HTMLCanvasElement) => {
        gl = canvas.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false });
        if (!gl) {
          glFailed = true;
          return;
        }
        const vs = compileShader(gl, gl.VERTEX_SHADER, VERT_SRC);
        const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAG_SRC);
        if (!vs || !fs) {
          glFailed = true;
          return;
        }
        program = gl.createProgram();
        if (!program) {
          glFailed = true;
          return;
        }
        gl.attachShader(program, vs);
        gl.attachShader(program, fs);
        gl.linkProgram(program);
        if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
          glFailed = true;
          return;
        }
        gl.useProgram(program);

        const buf = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
        const loc = gl.getAttribLocation(program, "a_pos");
        gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

        uRes = gl.getUniformLocation(program, "u_res");
        uOrigin = gl.getUniformLocation(program, "u_origin");
        uProgress = gl.getUniformLocation(program, "u_progress");
        uTime = gl.getUniformLocation(program, "u_time");
        uAlpha = gl.getUniformLocation(program, "u_alpha");
        uSeed = gl.getUniformLocation(program, "u_seed");
      };

      const frame = (now: number) => {
        const canvas = canvasRef.current;
        if (!canvas) {
          rafRef.current = requestAnimationFrame(frame);
          return;
        }
        if (!gl && !glFailed) initGL(canvas);
        if (glFailed || !gl || !program) {
          applyTheme(nextDark);
          document.documentElement.style.overflow = prevOverflow;
          setShowTakeover(false);
          setIsAnimating(false);
          return;
        }

        const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
        const cw = Math.round(window.innerWidth * dpr);
        const ch = Math.round(window.innerHeight * dpr);
        if (canvas.width !== cw || canvas.height !== ch) {
          canvas.width = cw;
          canvas.height = ch;
        }

        const rawT = clamp01((now - start) / duration);
        const timeSec = (now - start) * 0.001;

        if (nextDark && !switched && rawT >= 0.72) {
          switched = true;
          applyTheme(true);
        } else if (!nextDark && !switched && rawT >= 0.08) {
          switched = true;
          applyTheme(false);
        }

        const prog = nextDark
          ? clamp01(rawT / 0.78)
          : 1 - clamp01(rawT / 0.92);
        const alpha = nextDark
          ? rawT > 0.78
            ? 1 - clamp01((rawT - 0.78) / 0.22)
            : 1
          : 1;

        gl.viewport(0, 0, cw, ch);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

        gl.uniform2f(uRes, cw, ch);
        gl.uniform2f(uOrigin, ox, oy);
        gl.uniform1f(uProgress, prog);
        gl.uniform1f(uTime, timeSec);
        gl.uniform1f(uAlpha, alpha);
        gl.uniform1f(uSeed, seed);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

        if (rawT < 1) {
          rafRef.current = requestAnimationFrame(frame);
        } else {
          document.documentElement.style.overflow = prevOverflow;
          setShowTakeover(false);
          setIsAnimating(false);
        }
      };

      cancelAnimationFrame(rafRef.current);
      rafRef.current = requestAnimationFrame(frame);
    },
    [applyTheme, isAnimating, isVenom, reduceMotion],
  );

  return (
    <VenomThemeContext.Provider value={{ isVenom, isAnimating, venomHidden, setVenomHidden, toggleVenom }}>
      {children}

      {typeof document !== "undefined" &&
        showTakeover &&
        createPortal(
          <canvas
            ref={canvasRef}
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 z-[100001] w-full h-full"
          />,
          document.body,
        )}
    </VenomThemeContext.Provider>
  );
}
