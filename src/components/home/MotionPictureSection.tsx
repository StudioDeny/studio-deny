import { useWebsiteSectionConfig } from "@/lib/websiteSections";
import { responsiveImage } from "@/lib/image";
import { useIsMobile } from "@/hooks/use-mobile";

// mobile_url: optional phone version; phones fall back to video_url.
type MotionPictureConfig = {
  video_url: string;
  media_type?: "image" | "video";
  mobile_url?: string;
  mobile_media_type?: "image" | "video";
  subtext: string;
};

const DEFAULTS: MotionPictureConfig = { video_url: "/videos/studio-deny-3.mp4", media_type: "video", subtext: "" };

export function MotionPictureSection() {
  const { config: cfg, isVisible: visible } = useWebsiteSectionConfig<MotionPictureConfig>("motion_picture", DEFAULTS);
  const isMobile = useIsMobile();
  const onPhone = isMobile && !!cfg.mobile_url && cfg.mobile_url.startsWith("/videos/");
  const src = onPhone
    ? cfg.mobile_url!
    : cfg.video_url?.startsWith("/videos/")
      ? cfg.video_url
      : "/videos/studio-deny-3.mp4";
  const mediaType = "video" as const;

  if (!visible || !src) return null;

  return (
    <section className="relative h-[60dvh] sm:h-[68dvh] min-h-[420px] max-h-[680px] w-full overflow-hidden flex items-center justify-center border-y border-border bg-[#0A0A0A]">
      {mediaType === "video" ? (
        <video key={src} autoPlay loop muted playsInline preload="metadata"
          className="absolute inset-0 w-full h-full object-cover">
          <source src={src} type="video/mp4" />
        </video>
      ) : (
        <img
          key={src}
          {...responsiveImage(src, { maxWidth: 3200, sizes: "100vw" })}
          alt=""
          loading="lazy"
          decoding="async"
          className="absolute inset-0 w-full h-full object-cover"
        />
      )}
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-black/35 z-[1]" />
    </section>
  );
}
