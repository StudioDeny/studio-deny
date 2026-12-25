import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Star, Image as ImagePlus, X, CheckCircle as CheckCircle2, SpinnerGap as Loader2 } from "@phosphor-icons/react";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import {
  listReviewsFor,
  averageRatingFromList,
  canUserReviewProduct,
  uploadReviewImage,
  submitProductReview,
  type Review,
} from "@/lib/reviews";
import { playTap, playSuccess } from "@/lib/sfx";

export function Reviews({ slug }: { slug: string }) {
  const { user } = useAuth();
  const [reviews, setReviews] = useState<Review[]>([]);
  const [canReview, setCanReview] = useState(false);
  const [formOpen, setFormOpen] = useState(false);

  // Form state
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [images, setImages] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    listReviewsFor(slug).then((list) => {
      if (alive) setReviews(list);
    });
    return () => { alive = false; };
  }, [slug]);

  useEffect(() => {
    let alive = true;
    if (!user?.email) {
      setCanReview(false);
      return;
    }
    canUserReviewProduct(slug, user.email).then((ok) => {
      if (alive) setCanReview(ok);
    });
    return () => { alive = false; };
  }, [slug, user?.email]);

  const { avg, count } = averageRatingFromList(reviews);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (!files.length || !user?.id) return;
    if (images.length + files.length > 4) {
      toast.error("You can upload up to 4 photos per review");
      return;
    }
    setUploading(true);
    try {
      const uploaded = await Promise.all(files.map((f) => uploadReviewImage(f, user.id)));
      setImages((prev) => [...prev, ...uploaded]);
      playTap();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Image upload failed");
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.id || !user.email) return;
    if (!title.trim() || !body.trim()) {
      toast.error("Please add a headline and review text");
      return;
    }
    setSubmitting(true);
    try {
      const authorName = user.name?.trim() || user.email.split("@")[0];
      const created = await submitProductReview({
        slug,
        userId: user.id,
        email: user.email,
        authorName,
        rating,
        title,
        body,
        images,
      });
      setReviews((prev) => [created, ...prev]);
      setTitle("");
      setBody("");
      setImages([]);
      setRating(5);
      setFormOpen(false);
      playSuccess();
      toast.success("Thank you! Your review has been published.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not submit review");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="px-4 sm:px-8 lg:px-14 max-w-[1680px] mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
        <div className="space-y-1.5">
          <h2 className="type-h2 text-zinc-950">Reviews</h2>
          {count > 0 && (
            <div className="flex items-center gap-2.5 tabular-nums">
              <Stars value={avg} />
              <span className="text-sm font-medium text-zinc-950">{avg.toFixed(1)}</span>
              <span className="text-xs text-zinc-500">Based on {count} {count === 1 ? "review" : "reviews"}</span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-3">
          {!user ? (
            <Link
              to="/account"
              className="rounded-full bg-zinc-950 text-white px-5 h-10 inline-flex items-center text-[11px] font-medium tracking-[0.12em] uppercase hover:bg-zinc-800 transition-colors"
            >
              Sign in to review
            </Link>
          ) : canReview ? (
            <button
              type="button"
              onClick={() => { playTap(); setFormOpen((o) => !o); }}
              className={`rounded-full px-5 h-10 text-[11px] font-medium tracking-[0.12em] uppercase transition-all ${
                formOpen
                  ? "ring-1 ring-inset ring-black/15 bg-white text-zinc-700 hover:ring-zinc-950"
                  : "bg-zinc-950 text-white hover:bg-zinc-800"
              }`}
            >
              {formOpen ? "Cancel" : "Write a review"}
            </button>
          ) : (
            <span className="text-[11px] text-zinc-500">
              Verified buyers can review
            </span>
          )}
        </div>
      </div>

      {/* Write Review Form (Verified Buyers Only) */}
      {formOpen && canReview && (
        <form
          onSubmit={handleSubmit}
          className="mb-8 rounded-2xl bg-white border border-black/10 p-6 sm:p-7 shadow-xs space-y-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-black/8">
            <div>
              <h3 className="text-sm font-medium text-zinc-950">Share your fit &amp; feedback</h3>
              <p className="text-xs text-zinc-500 mt-0.5">Verified purchase</p>
            </div>
            <div className="flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((star) => {
                const active = star <= (hoverRating || rating);
                return (
                  <button
                    key={star}
                    type="button"
                    aria-label={`Rate ${star} stars`}
                    onMouseEnter={() => setHoverRating(star)}
                    onMouseLeave={() => setHoverRating(0)}
                    onClick={() => { playTap(); setRating(star); }}
                    className="p-1 transition-transform hover:scale-110"
                  >
                    <Star
                      weight={active ? "fill" : "regular"}
                      className={`size-5 ${active ? "text-zinc-950" : "text-zinc-300"}`}
                    />
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-[10px] font-medium tracking-[0.16em] uppercase text-zinc-500 mb-1.5">
                Headline
              </label>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Heavyweight fabric, fits true to size"
                maxLength={80}
                className="w-full h-10 rounded-xl border border-black/10 bg-white px-3.5 text-sm outline-none focus:border-zinc-950 transition-colors"
                required
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-[10px] font-medium tracking-[0.16em] uppercase text-zinc-500 mb-1.5">
                Your Review
              </label>
              <textarea
                rows={3}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="Tell others about the fit, fabric weight, print quality..."
                maxLength={800}
                className="w-full rounded-xl border border-black/10 bg-white p-3.5 text-sm outline-none focus:border-zinc-950 transition-colors resize-y"
                required
              />
            </div>
          </div>

          {/* Photo Upload */}
          <div>
            <div className="text-[10px] font-medium tracking-[0.16em] uppercase text-zinc-500 mb-2">
              Photos (Optional · up to 4)
            </div>
            <div className="flex flex-wrap items-center gap-3">
              {images.map((url, idx) => (
                <div key={url + idx} className="relative size-16 rounded-xl overflow-hidden border border-black/10 group">
                  <img src={url} alt="" className="w-full h-full object-cover" />
                  <button
                    type="button"
                    onClick={() => setImages((prev) => prev.filter((_, i) => i !== idx))}
                    className="absolute top-1 right-1 size-5 rounded-full bg-black/75 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                    aria-label="Remove photo"
                  >
                    <X className="size-3" />
                  </button>
                </div>
              ))}
              {images.length < 4 && (
                <label className="size-16 rounded-xl border border-dashed border-black/20 hover:border-zinc-950 flex flex-col items-center justify-center gap-1 cursor-pointer text-zinc-500 hover:text-zinc-950 transition-colors">
                  {uploading ? <Loader2 className="size-4 animate-spin" /> : <ImagePlus className="size-4" />}
                  <span className="text-[9px] font-medium uppercase">Add</span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    disabled={uploading}
                    onChange={handleImageUpload}
                    className="hidden"
                  />
                </label>
              )}
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={submitting || uploading}
              className="cta cta-primary h-11 px-7 rounded-full bg-zinc-950 text-white hover:bg-zinc-800 disabled:opacity-50 text-[11px] font-medium tracking-[0.16em] uppercase inline-flex items-center gap-2 transition-colors"
            >
              {submitting && <Loader2 className="size-3.5 animate-spin" />}
              {submitting ? "Publishing..." : "Publish Review"}
            </button>
          </div>
        </form>
      )}

      {/* Reviews Grid — 2 columns when 2 or 4 items so there's never an orphan card */}
      <ul
        className={`flex md:grid gap-3.5 overflow-x-auto md:overflow-visible overflow-y-hidden snap-x snap-mandatory overscroll-y-auto no-scrollbar -mx-4 px-4 md:mx-0 md:px-0 pb-1 ${
          reviews.length === 2 || reviews.length === 4 ? "md:grid-cols-2" : "md:grid-cols-3"
        }`}
      >
        {reviews.map((r, i) => (
          <li
            key={r.id ?? i}
            className="shrink-0 w-[84%] sm:w-[65%] md:w-auto snap-center rounded-2xl bg-[#F3F4F6]/85 backdrop-blur-sm ring-1 ring-inset ring-black/[0.06] p-6 flex flex-col justify-between gap-5"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <Stars value={r.rating} />
                {r.verified && (
                  <span className="inline-flex items-center gap-1 text-[10px] font-medium tracking-[0.06em] uppercase text-zinc-500">
                    <CheckCircle2 className="size-3 text-zinc-800" weight="fill" /> Verified
                  </span>
                )}
              </div>

              <h3 className="font-display font-medium text-[15px] tracking-[-0.01em] text-zinc-950 mt-3.5 leading-snug">
                {r.title}
              </h3>
              <p className="text-[13px] text-zinc-600 mt-1.5 leading-relaxed">
                {r.body}
              </p>

              {r.images && r.images.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-4">
                  {r.images.map((url, idx) => (
                    <button
                      key={url + idx}
                      type="button"
                      onClick={() => setLightboxUrl(url)}
                      className="size-14 rounded-xl overflow-hidden ring-1 ring-black/10 hover:opacity-90 transition-opacity"
                    >
                      <img src={url} alt="" className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="flex items-center justify-between text-[10.5px] tracking-[0.08em] uppercase text-zinc-400">
              <span className="text-zinc-700 font-medium">{r.author}</span>
              <span className="tabular-nums">{r.date}</span>
            </div>
          </li>
        ))}
      </ul>

      {/* Simple Photo Lightbox */}
      {lightboxUrl && (
        <div
          className="fixed inset-0 z-[150] bg-black/80 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setLightboxUrl(null)}
        >
          <button
            type="button"
            aria-label="Close image"
            onClick={() => setLightboxUrl(null)}
            className="absolute top-5 right-5 size-10 rounded-full bg-white/15 text-white flex items-center justify-center hover:bg-white/25"
          >
            <X className="size-5" />
          </button>
          <img
            src={lightboxUrl}
            alt="Review photo"
            className="max-w-full max-h-[85vh] rounded-2xl object-contain"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </section>
  );
}

function Stars({ value }: { value: number }) {
  return (
    <div className="inline-flex gap-0.5">
      {[1, 2, 3, 4, 5].map((i) => {
        const filled = i <= Math.round(value);
        return (
          <Star
            key={i}
            weight={filled ? "fill" : "regular"}
            className={`size-3.5 ${filled ? "text-zinc-950" : "text-zinc-300"}`}
          />
        );
      })}
    </div>
  );
}
