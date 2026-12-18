import { useState, type FormEvent } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X, Copy, Check, Loader2 } from "lucide-react";
import type { SignupPopupConfig } from "@/lib/signupPopup";
import { fillTokens } from "@/lib/signupPopup";
import { responsiveImage, thumbImage } from "@/lib/image";

export type SignupValues = { name: string; email: string; phone: string; password: string };

type Props = {
  open?: boolean;
  cfg: SignupPopupConfig;
  stage: "form" | "success";
  code: string | null;
  discountLabel: string;
  error: string | null;
  submitting: boolean;
  onSubmit: (v: SignupValues) => void;
  onClose: () => void;
  onLogin: () => void;
  onCta: () => void;
  /** Admin preview: render inline (no fixed overlay) and force a device width. */
  preview?: boolean;
  device?: "desktop" | "mobile";
};

function validate(v: SignupValues): string | null {
  if (v.name.trim().length < 2) return "Enter your name";
  if (!/^\S+@\S+\.\S+$/.test(v.email.trim())) return "Enter a valid email";
  if (!/^[0-9]{10}$/.test(v.phone.trim())) return "Enter a 10-digit phone number";
  if (v.password.length < 6) return "Password must be at least 6 characters";
  return null;
}

export function SignupPopupView(p: Props) {
  const { cfg } = p;
  const [v, setV] = useState<SignupValues>({ name: "", email: "", phone: "", password: "" });
  const [localError, setLocalError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const isMobile = p.device === "mobile";
  const showMedia = cfg.layout !== "form_only";
  // On real phones the media panel follows show_media_on_mobile via CSS;
  // in the admin mobile preview we apply the same rule directly.
  const mediaClass = !showMedia ? "hidden" : isMobile ? (cfg.show_media_on_mobile ? "block h-40" : "hidden") : cfg.show_media_on_mobile ? "block h-40 md:h-auto" : "hidden md:block";
  const rowClass = isMobile ? "flex flex-col" : `flex flex-col md:flex-row ${cfg.layout === "media_right" ? "md:flex-row-reverse" : ""}`;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const problem = validate(v);
    setLocalError(problem);
    if (!problem) p.onSubmit(v);
  };

  const copy = async () => {
    if (!p.code) return;
    try { await navigator.clipboard.writeText(p.code); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch { /* clipboard blocked */ }
  };

  const field = (key: keyof SignupValues, placeholder: string, type = "text") => (
    <input
      value={v[key]}
      onChange={(e) => setV((s) => ({ ...s, [key]: e.target.value }))}
      placeholder={placeholder}
      type={type}
      inputMode={key === "phone" ? "numeric" : undefined}
      autoComplete={key === "password" ? "new-password" : key === "phone" ? "tel" : key}
      className="w-full h-10 px-0.5 md:px-3.5 rounded-none md:rounded-xl border-0 border-b md:border bg-transparent outline-none text-[13px] md:text-sm transition-colors focus:border-current placeholder:opacity-50"
      style={{ borderColor: `${cfg.form_text_color}26`, color: cfg.form_text_color }}
    />
  );

  const card = (
    <motion.div
      initial={p.preview ? false : { y: "100%", opacity: 0.6 }}
      animate={{ y: 0, opacity: 1 }}
      exit={{ y: "100%", opacity: 0.6 }}
      transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
      className={`relative w-full ${isMobile ? "max-w-[380px] rounded-t-2xl rounded-b-none" : "max-w-full md:max-w-[840px] rounded-t-2xl rounded-b-none md:rounded-2xl"} max-h-[90dvh] overflow-y-auto shadow-2xl border border-black/10 ${rowClass}`}
      style={{ background: cfg.form_bg_color }}
      role="dialog"
      aria-modal="true"
      aria-label={cfg.form_title}
      onClick={(e) => e.stopPropagation()}
    >
      <button
        type="button"
        onClick={p.onClose}
        aria-label="Close"
        className="absolute top-3.5 right-3.5 z-10 size-8 rounded-full bg-black/[0.05] hover:bg-black/10 flex items-center justify-center transition-colors"
        style={{ color: cfg.form_text_color }}
      >
        <X className="size-4" />
      </button>

      {/* Media / brand panel */}
      <div className={`relative overflow-hidden md:w-1/2 md:min-h-[440px] ${mediaClass}`} style={{ background: cfg.bg_color }}>
        {cfg.bg_type === "image" && cfg.bg_image_url && <img {...responsiveImage(cfg.bg_image_url, { maxWidth: 1280, sizes: "(min-width: 768px) 50vw, 100vw" })} alt="" decoding="async" className="absolute inset-0 w-full h-full object-cover" />}
        {cfg.bg_type === "video" && cfg.bg_video_url && <video src={cfg.bg_video_url} autoPlay loop muted playsInline className="absolute inset-0 w-full h-full object-cover" />}
        {cfg.bg_type !== "color" && <div className="absolute inset-0" style={{ background: cfg.overlay_color, opacity: cfg.overlay_opacity / 100 }} />}
        <div className="relative h-full flex flex-col items-center justify-center text-center p-8 md:p-10 gap-3">
          {cfg.logo_url && <img src={thumbImage(cfg.logo_url, 480)} alt="" decoding="async" className="h-10 md:h-14 object-contain" />}
          <h2 className="font-sans font-medium tracking-[-0.025em] text-2xl md:text-3xl leading-tight" style={{ color: cfg.heading_color }}>{cfg.heading}</h2>
          <p className="text-xs md:text-sm max-w-[28ch] leading-relaxed opacity-85" style={{ color: cfg.subheading_color }}>{cfg.subheading}</p>
        </div>
      </div>

      {/* Form / success panel */}
      <div className={`${showMedia && !isMobile ? "md:w-1/2" : "w-full"} px-5 pt-3 pb-7 sm:p-8 md:p-10 flex flex-col justify-center`} style={{ color: cfg.form_text_color }}>
        {/* Mobile bottom-sheet grab handle */}
        <div aria-hidden="true" className="w-9 h-1 rounded-full bg-black/15 mx-auto mb-4 md:hidden" />

        {p.stage === "form" ? (
          <form onSubmit={submit} className="space-y-3" noValidate>
            <div className="text-left md:text-center mb-3 md:mb-4">
              <div className="font-sans text-lg md:text-xl font-medium tracking-[-0.02em]">{cfg.form_title}</div>
              <p className="text-xs opacity-60 mt-0.5">{cfg.form_subtitle}</p>
            </div>
            {field("name", cfg.name_placeholder)}
            {field("email", cfg.email_placeholder, "email")}
            {field("phone", cfg.phone_placeholder, "tel")}
            {field("password", cfg.password_placeholder, "password")}
            {(localError || p.error) && <p className="text-xs text-red-600">{localError || p.error}</p>}
            <button
              type="submit"
              disabled={p.submitting}
              className="w-full h-11 rounded-xl font-sans font-medium text-[11px] tracking-[0.14em] uppercase inline-flex items-center justify-center gap-2 disabled:opacity-60 hover:opacity-90 transition-opacity mt-2"
              style={{ background: cfg.submit_bg_color, color: cfg.submit_text_color }}
            >
              {p.submitting && <Loader2 className="size-4 animate-spin" />} {cfg.submit_text}
            </button>
            <div className="flex items-center justify-between gap-2 pt-1">
              <button type="button" onClick={p.onLogin} className="text-[11px] font-medium border-b border-current/30 pb-0.5 opacity-75 hover:opacity-100 transition-opacity">
                {cfg.login_link_text}
              </button>
            </div>
            <p className="text-[10.5px] opacity-50 text-left md:text-center leading-relaxed pt-1">{cfg.terms_text}</p>
          </form>
        ) : (
          <div className="text-center space-y-4">
            <div className="font-sans text-2xl font-semibold tracking-[-0.02em]">{cfg.success_heading}</div>
            {/* No code issued (welcome offer switched off) → skip the code message rather than show it with a blank. */}
            {p.code && <p className="text-xs sm:text-sm opacity-75 leading-relaxed">{fillTokens(cfg.success_body, { code: p.code, discount: p.discountLabel })}</p>}
            {p.code && (
              <div className="flex items-stretch rounded-full overflow-hidden border" style={{ borderColor: `${cfg.form_text_color}33` }}>
                <span className="flex-1 text-mono text-base sm:text-lg tracking-[0.2em] py-2.5 pl-4">{p.code}</span>
                <button type="button" onClick={copy} className="px-5 text-xs font-mono font-medium tracking-[0.16em] uppercase inline-flex items-center gap-2" style={{ background: cfg.submit_bg_color, color: cfg.submit_text_color }}>
                  {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />} {copied ? "COPIED" : cfg.copy_button_text}
                </button>
              </div>
            )}
            <button type="button" onClick={p.onCta} className="w-full h-11 rounded-full border font-mono font-medium text-xs tracking-[0.18em] uppercase hover:opacity-80 transition-opacity" style={{ borderColor: cfg.form_text_color }}>
              {cfg.cta_text}
            </button>
          </div>
        )}
      </div>
    </motion.div>
  );

  if (p.preview) return <div className="flex justify-center p-4 bg-black/60">{card}</div>;
  return (
    <AnimatePresence>
      {(p.open ?? true) && (
        <motion.div
          key="signup-popup-overlay"
          data-overlay
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.24 }}
          className="fixed inset-0 z-[200] flex items-end md:items-center justify-center p-0 md:p-6 bg-black/50 backdrop-blur-xs"
          onClick={(e) => { if (e.target === e.currentTarget) p.onClose(); }}
        >
          {card}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
