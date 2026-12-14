import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import type { UseFormRegister, FieldErrors } from "react-hook-form";
import { useState, useEffect, useRef } from "react";
import { checkRateLimit, recordAttempt, formatMs } from "@/lib/rateLimit";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useCart, formatINR } from "@/context/CartContext";
import { useAuth } from "@/context/AuthContext";
import { createOrder, ordersFor, type Order } from "@/lib/orders";
import { openRazorpay, CouponRejectedError } from "@/lib/razorpay";
import { getLoyaltySettings, getInvoiceTemplate, DEFAULT_LOYALTY_SETTINGS } from "@/lib/settings";
import { pointsFromOrders, tierFor } from "@/lib/loyalty";
import { fetchQuote, fetchAvailableCoupons, quoteLines, couponErrorMessage, type AvailableCoupon, type OrderQuote } from "@/lib/coupons";
import { CouponSheet } from "@/components/checkout/CouponSheet";
import { listAddresses, saveAddress, type SavedAddress } from "@/lib/addresses";
import { supabase } from "@/lib/supabase";
import { toast } from "sonner";
import { Lock, Sparkles, Truck, Tag, X, ChevronRight, Store } from "lucide-react";
import { thumbImage } from "@/lib/image";

export const Route = createFileRoute("/checkout")({
  component: Checkout,
  head: () => ({ meta: [{ title: "Checkout — STUDIO DENY" }, { name: "robots", content: "noindex, nofollow" }] }),
});

const schema = z.object({
  email: z.string().email(),
  name: z.string().min(2).max(80),
  phone: z.string().regex(/^\+?[0-9 -]{10,15}$/, "Enter a valid phone"),
  line1: z.string().min(5).max(120),
  city: z.string().min(2).max(60),
  state: z.string().min(2).max(60),
  pincode: z.string().regex(/^[0-9]{6}$/, "6-digit pincode"),
});
type FormValues = z.infer<typeof schema>;
// Store pickup asks only for contact details: nothing is shipped.
const fullResolver = zodResolver(schema);
const pickupResolver = zodResolver(schema.pick({ email: true, name: true, phone: true })) as unknown as typeof fullResolver;

function FieldImpl(props: {
  label: string;
  name: keyof FormValues;
  type?: string;
  placeholder?: string;
  full?: boolean;
  register: UseFormRegister<FormValues>;
  errors: FieldErrors<FormValues>;
}) {
  return (
    <div className={props.full ? "sm:col-span-2" : ""}>
      <label className="block text-[10px] font-medium tracking-[0.18em] uppercase text-zinc-500">{props.label}</label>
      <input
        {...props.register(props.name)}
        type={props.type ?? "text"}
        placeholder={props.placeholder}
        className="mt-1.5 w-full rounded-xl bg-white/75 backdrop-blur-md border border-black/10 h-11 px-3.5 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-950 focus:bg-white outline-none transition-colors"
      />
      {props.errors[props.name] && <p className="text-xs text-red-600 mt-1">{props.errors[props.name]?.message as string}</p>}
    </div>
  );
}

function Checkout() {
  const { items, clear } = useCart();
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [paying, setPaying] = useState(false);
  const [payMethod, setPayMethod] = useState<"razorpay" | "cod" | "pickup">("razorpay");
  const pickup = payMethod === "pickup";
  const fulfillment = pickup ? "pickup" : "delivery";
  const pickupRef = useRef(false);
  pickupRef.current = pickup;
  // Store shown for pickup: the address and phone from the invoice settings.
  const [store, setStore] = useState<{ address: string; phone: string } | null>(null);
  useEffect(() => { getInvoiceTemplate().then((t) => { if (t) setStore({ address: t.address, phone: t.phone }); }); }, []);
  // COD eligibility from the last delivery quote (a pickup quote never offers COD).
  const [codEligible, setCodEligible] = useState(false);

  // Loyalty tier is only used for the summary LABEL; the amount comes from the server quote.
  const [settings, setSettings] = useState(DEFAULT_LOYALTY_SETTINGS);
  const [userOrders, setUserOrders] = useState<Order[]>([]);
  useEffect(() => {
    if (user) ordersFor(user.email).then(setUserOrders);
  }, [user]);
  useEffect(() => { getLoyaltySettings().then(setSettings); }, []);
  const tier = tierFor(pointsFromOrders(userOrders));
  const discountPct = settings.discount[tier.name as keyof typeof settings.discount] ?? 0;

  const [appliedCoupon, setAppliedCoupon] = useState<string | null>(null);
  const [couponMsg, setCouponMsg] = useState<string | null>(null);
  const [quote, setQuote] = useState<OrderQuote | null>(null);
  const [quoteFailed, setQuoteFailed] = useState(false);
  // Coupon list for the "Apply coupon" sheet: undefined = loading, null = failed.
  const [coupons, setCoupons] = useState<AvailableCoupon[] | null | undefined>(undefined);
  const [couponSheet, setCouponSheet] = useState(false);
  // The code being checked by the quote right now (spinner in the sheet), and
  // the code that was working before it — kept if the new one fails.
  const [checkingCode, setCheckingCode] = useState<string | null>(null);
  const checkingRef = useRef<string | null>(null);
  const fallbackRef = useRef<string | null>(null);

  // Re-price whenever the bag or the applied code changes. The server is
  // the only place money is computed.
  const linesKey = JSON.stringify(quoteLines(items));
  useEffect(() => {
    if (!user || items.length === 0) return;
    let cancelled = false;
    setQuoteFailed(false);
    fetchQuote(quoteLines(items), appliedCoupon, fulfillment)
      .then((q) => {
        if (cancelled) return;
        if (fulfillment === "delivery") setCodEligible(q.cod_available);
        const asked = appliedCoupon !== null && checkingRef.current === appliedCoupon;
        if (asked) { checkingRef.current = null; setCheckingCode(null); }
        if (appliedCoupon && q.coupon_error) {
          setCouponMsg(couponErrorMessage(q.coupon_error, q.coupon_min_order, q.coupon_scope));
          setAppliedCoupon(asked ? fallbackRef.current : null);
          return;
        }
        if (asked) setCouponSheet(false);
        setQuote(q);
      })
      .catch(() => {
        if (cancelled) return;
        checkingRef.current = null;
        setCheckingCode(null);
        setQuoteFailed(true);
      });
    return () => { cancelled = true; };
  }, [user, linesKey, appliedCoupon, fulfillment]);

  useEffect(() => {
    if (!user || items.length === 0) return;
    let cancelled = false;
    fetchAvailableCoupons(quoteLines(items)).then((list) => { if (!cancelled) setCoupons(list); });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, linesKey]);

  const applyCoupon = (code: string) => {
    const c = code.trim().toUpperCase();
    if (!c) return;
    setCouponMsg(null);
    if (c === appliedCoupon && quote?.coupon_code === c) { setCouponSheet(false); return; }
    fallbackRef.current = quote?.coupon_code ?? null;
    checkingRef.current = c;
    setCheckingCode(c);
    setAppliedCoupon(c);
  };
  const removeCoupon = () => { setAppliedCoupon(null); setCouponMsg(null); };
  const usableCoupons = (coupons ?? []).filter((c) => !c.error);

  const codAvailable = codEligible;

  // If COD becomes unavailable, reset to Razorpay
  useEffect(() => {
    if (!codAvailable && payMethod === "cod") setPayMethod("razorpay");
  }, [codAvailable]);

  const { register, handleSubmit, setValue, formState: { errors } } = useForm<FormValues>({
    resolver: ((values, context, options) =>
      (pickupRef.current ? pickupResolver : fullResolver)(values, context, options)) as typeof fullResolver,
    defaultValues: { email: user?.email ?? "", name: user?.name ?? "" },
  });

  const [saved, setSaved] = useState<SavedAddress[]>([]);
  const [pickedId, setPickedId] = useState<string | "new">("new");
  const [saveNew, setSaveNew] = useState(true);
  // The address last saved from this form, so a retried/cancelled payment
  // doesn't save the same new address again.
  const lastSavedAddress = useRef<string | null>(null);

  const fillFrom = (a: SavedAddress) => {
    setValue("name", a.name); setValue("phone", a.phone); setValue("line1", a.line1);
    setValue("city", a.city); setValue("state", a.state); setValue("pincode", a.pincode);
  };

  // Pre-fill the default address once per visit. Keyed on the user id, not
  // the user object: a session refresh creates a new object and must not
  // overwrite an address the customer is typing.
  const prefilledFor = useRef<string | null>(null);
  useEffect(() => {
    if (!user || prefilledFor.current === user.id) return;
    prefilledFor.current = user.id;
    listAddresses().then((list) => {
      setSaved(list);
      const def = list.find((a) => a.is_default) ?? list[0];
      if (def) { setPickedId(def.id); fillFrom(def); }
    });
  }, [user?.id]);

  // Asks the database whether every bag line still has enough stock, so we
  // never take money for a size that just sold out. Returns a message or null.
  const stockProblem = async (): Promise<string | null> => {
    const lines = items.filter((i) => i.variantId).map((i) => ({ variant_id: i.variantId, qty: i.qty }));
    if (lines.length === 0) return null;
    const { data, error } = await supabase.rpc("check_cart_stock" as never, { p_items: lines } as never);
    if (error) return null; // a failed check never blocks payment; stock is still recorded on the order
    const short = (data ?? []) as unknown as { variant_id: string; size: string | null; color: string | null; available: number }[];
    if (short.length === 0) return null;
    return short
      .map((s) => {
        const name = items.find((i) => i.variantId === s.variant_id)?.product.name ?? "An item";
        const opt = [s.color, s.size].filter(Boolean).join(" / ");
        return s.available === 0 ? `${name} (${opt}) just sold out` : `Only ${s.available} left of ${name} (${opt})`;
      })
      .join(". ") + ". Please update your bag.";
  };

  const onSubmit = async (data: FormValues) => {
    if (items.length === 0) return toast.error("Your bag is empty");
    if (!quote) return toast.error("Still pricing your bag — try again in a second");
    const rl = checkRateLimit("checkout", 5, 30 * 60 * 1000, 30 * 60 * 1000);
    if (!rl.allowed) {
      toast.error(`Too many orders placed. Try again in ${formatMs(rl.lockedUntil! - Date.now())}.`);
      return;
    }
    setPaying(true);
    const problem = await stockProblem();
    if (problem) {
      setPaying(false);
      toast.error(problem, { duration: 8000 });
      return;
    }
    const address = pickup
      ? { name: data.name, phone: data.phone, line1: `STORE PICKUP — ${store?.address ?? "Studio Deny store"}`, city: "", state: "", pincode: "" }
      : {
          name: data.name, phone: data.phone, line1: data.line1,
          city: data.city, state: data.state, pincode: data.pincode,
        };
    const addressKey = JSON.stringify(address);
    if (!pickup && pickedId === "new" && saveNew && lastSavedAddress.current !== addressKey) {
      lastSavedAddress.current = addressKey;
      saveAddress({ label: "", name: data.name, phone: data.phone, line1: data.line1, city: data.city, state: data.state, pincode: data.pincode, is_default: saved.length === 0 })
        .catch(() => { /* saving the address is a convenience; never block payment */ });
    }

    if (payMethod === "cod") {
      try {
        await openRazorpay({
          checkout: { items: quoteLines(items), couponCode: appliedCoupon, paymentType: "cod_advance" },
          name: "STUDIO DENY",
          description: `COD Advance — ${items.length} item(s)`,
          prefill: { name: data.name, email: data.email, contact: data.phone },
          notes: { city: data.city, pincode: data.pincode, payment_type: "cod_advance" },
          onDismiss: () => { setPaying(false); toast.error("Payment cancelled"); },
          onVerifyFailed: (message) => { setPaying(false); toast.error(message); },
          onSuccess: async (paymentId, paidQuote) => {
            try {
              const order = await createOrder({
                email: data.email, userId: user?.id, items, address, paymentId,
                quote: paidQuote,
                payment_method: "cod",
                cod_advance_paid: true,
              });
              recordAttempt("checkout", 5, 30 * 60 * 1000, 30 * 60 * 1000);
              toast.success("COD order placed! Advance paid.");
              clear();
              navigate({ to: "/order/$id", params: { id: order.id } });
            } catch {
              setPaying(false);
              toast.error(`Payment succeeded (${paymentId}) but saving the order failed. Contact support.`);
            }
          },
        });
      } catch (e: any) {
        setPaying(false);
        if (e instanceof CouponRejectedError) {
          setCouponMsg(couponErrorMessage(e.couponError, e.minOrder, quote?.coupon_scope));
          setAppliedCoupon(null);
          return;
        }
        toast.error(e?.message ?? "Payment failed to start");
      }
    } else {
      try {
        await openRazorpay({
          checkout: { items: quoteLines(items), couponCode: appliedCoupon, paymentType: "full", fulfillment },
          name: "STUDIO DENY",
          description: pickup ? `${items.length} item(s) — Store pickup` : `${items.length} item(s) — Drop 014`,
          prefill: { name: data.name, email: data.email, contact: data.phone },
          notes: pickup ? { fulfillment: "pickup" } : { city: data.city, pincode: data.pincode },
          onDismiss: () => { setPaying(false); toast.error("Payment cancelled"); },
          onVerifyFailed: (message) => { setPaying(false); toast.error(message); },
          onSuccess: async (paymentId, paidQuote) => {
            try {
              const order = await createOrder({
                email: data.email, userId: user?.id, items, address, paymentId,
                quote: paidQuote,
                payment_method: "razorpay",
                fulfillment,
              });
              recordAttempt("checkout", 5, 30 * 60 * 1000, 30 * 60 * 1000);
              toast.success(pickup ? "Paid — collect your order from the store within 7 days" : "Payment successful");
              clear();
              navigate({ to: "/order/$id", params: { id: order.id } });
            } catch {
              setPaying(false);
              toast.error(`Payment succeeded (${paymentId}) but saving the order failed. Contact support.`);
            }
          },
        });
      } catch (e: any) {
        setPaying(false);
        if (e instanceof CouponRejectedError) {
          setCouponMsg(couponErrorMessage(e.couponError, e.minOrder, quote?.coupon_scope));
          setAppliedCoupon(null);
          return;
        }
        toast.error(e?.message ?? "Payment failed to start");
      }
    }
  };

  if (items.length === 0) {
    return (
      <section className="px-4 sm:px-8 lg:px-16 py-24 text-center">
        <h1 className="type-h2">NOTHING TO CHECKOUT</h1>
        <Link to="/shop" className="mt-6 inline-block text-mono text-xs tracking-widest text-primary hover:underline">SHOP</Link>
      </section>
    );
  }

  if (!authLoading && !user) {
    return (
      <section className="px-4 sm:px-8 lg:px-16 py-24 min-h-[70vh] flex flex-col items-center justify-center text-center">
        <h1 className="type-h2 mb-4">LOGIN TO ORDER</h1>
        <p className="text-muted-foreground max-w-sm mb-8 leading-relaxed">
          Create an account or sign in to complete your purchase and track your orders.
        </p>
        <div className="flex gap-3 flex-wrap justify-center">
          <Link to="/login" className="cta cta-primary rounded-full bg-primary text-primary-foreground px-8 py-3.5 text-mono text-xs tracking-widest hover:opacity-90 transition-opacity">
            LOGIN
          </Link>
          <Link to="/signup" className="cta cta-secondary rounded-full border border-border px-8 py-3.5 text-mono text-xs tracking-widest hover:border-primary hover:text-primary transition-colors">
            CREATE ACCOUNT
          </Link>
        </div>
      </section>
    );
  }

  const Field = (props: { label: string; name: keyof FormValues; type?: string; placeholder?: string; full?: boolean }) => (
    <FieldImpl {...props} register={register} errors={errors} />
  );

  return (
    <section className="px-4 sm:px-8 lg:px-14 pt-6 md:pt-10 pb-20 max-w-[1680px] mx-auto">
      <div className="mb-8">
        <div className="text-[10px] font-medium tracking-[0.22em] uppercase text-zinc-400 mb-1.5">
          Secure Checkout
        </div>
        <h1 className="type-h2 text-left">Checkout</h1>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_400px] gap-6 lg:gap-8">
        <div className="space-y-5">
          <div className="rounded-2xl bg-white/75 backdrop-blur-xl border border-black/8 p-5 sm:p-6 shadow-[0_4px_24px_rgba(0,0,0,0.03)]">
            <h2 className="font-sans text-xs font-semibold tracking-[0.18em] uppercase text-zinc-950 pb-3.5 mb-4 border-b border-black/8">Contact</h2>
            <div className="grid sm:grid-cols-2 gap-4">
              <Field label="EMAIL" name="email" type="email" full />
            </div>
          </div>

          <div className="rounded-2xl bg-white/75 backdrop-blur-xl border border-black/8 p-5 sm:p-6 shadow-[0_4px_24px_rgba(0,0,0,0.03)]">
            <h2 className="font-sans text-xs font-semibold tracking-[0.18em] uppercase text-zinc-950 pb-3.5 mb-4 border-b border-black/8">{pickup ? "Your Details" : "Shipping Address"}</h2>
            {!pickup && saved.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
                {saved.map((a) => (
                  <button key={a.id} type="button" onClick={() => { setPickedId(a.id); fillFrom(a); }}
                    className={`text-left rounded-xl border p-3.5 text-sm transition-all ${pickedId === a.id ? "border-zinc-950 bg-zinc-950/[0.03]" : "border-black/10 bg-white/60 hover:border-zinc-950/40"}`}>
                    <div className="font-medium text-zinc-950">{a.label ? `${a.label} · ` : ""}{a.name}</div>
                    <div className="text-zinc-500 text-xs mt-0.5">{a.line1}, {a.city} — {a.pincode}</div>
                    <div className="text-zinc-500 text-xs">{a.phone}</div>
                  </button>
                ))}
                <button type="button" onClick={() => { setPickedId("new"); (["name", "phone", "line1", "city", "state", "pincode"] as const).forEach((k) => setValue(k, "")); }}
                  className={`rounded-xl border border-dashed p-3.5 text-xs font-medium tracking-[0.14em] uppercase transition-colors ${pickedId === "new" ? "border-zinc-950 text-zinc-950 bg-zinc-950/[0.03]" : "border-black/15 text-zinc-500 hover:border-zinc-950/40"}`}>
                  + Use a new address
                </button>
              </div>
            )}
            <div className="grid sm:grid-cols-2 gap-4">
              <Field label="FULL NAME" name="name" />
              <Field label="PHONE" name="phone" placeholder="+91 9876543210" />
              {!pickup && (
                <>
                  <Field label="ADDRESS" name="line1" full />
                  <Field label="CITY" name="city" />
                  <Field label="STATE" name="state" />
                  <Field label="PINCODE" name="pincode" />
                </>
              )}
            </div>
            {!pickup && pickedId === "new" && (
              <label className="mt-4 flex items-center gap-2 text-xs text-zinc-600 cursor-pointer">
                <input type="checkbox" checked={saveNew} onChange={(e) => setSaveNew(e.target.checked)} className="accent-zinc-950" />
                Save this address to my account
              </label>
            )}
          </div>

          {/* Payment Method */}
          <div className="rounded-2xl bg-white/75 backdrop-blur-xl border border-black/8 p-5 sm:p-6 shadow-[0_4px_24px_rgba(0,0,0,0.03)]">
            <h2 className="font-sans text-xs font-semibold tracking-[0.18em] uppercase text-zinc-950 pb-3.5 mb-4 border-b border-black/8">Payment</h2>
            <div className="space-y-3">
              {/* Razorpay option */}
              <label
                className={`flex items-center gap-3.5 rounded-xl border p-4 cursor-pointer transition-all ${
                  payMethod === "razorpay" ? "border-zinc-950 bg-white shadow-2xs" : "border-black/10 bg-white/60 hover:border-zinc-950/40"
                }`}
              >
                <input
                  type="radio"
                  name="payMethod"
                  value="razorpay"
                  checked={payMethod === "razorpay"}
                  onChange={() => setPayMethod("razorpay")}
                  className="accent-zinc-950"
                />
                <div className="size-10 rounded-lg bg-zinc-950 text-white flex items-center justify-center font-semibold text-[11px] tracking-wider shrink-0">RZP</div>
                <div>
                  <div className="font-medium text-sm text-zinc-950">Razorpay — Pay Now</div>
                  <div className="text-xs text-zinc-500">UPI · Cards · Netbanking · Wallets</div>
                </div>
              </label>

              {/* COD option — only shown if eligible */}
              {codAvailable && (
                <label
                  className={`flex items-center gap-3.5 rounded-xl border p-4 cursor-pointer transition-all ${
                    payMethod === "cod" ? "border-zinc-950 bg-white shadow-2xs" : "border-black/10 bg-white/60 hover:border-zinc-950/40"
                  }`}
                >
                  <input
                    type="radio"
                    name="payMethod"
                    value="cod"
                    checked={payMethod === "cod"}
                    onChange={() => setPayMethod("cod")}
                    className="accent-zinc-950"
                  />
                  <div className="size-10 rounded-lg bg-black/[0.04] text-zinc-700 flex items-center justify-center shrink-0">
                    <Truck className="size-4" />
                  </div>
                  <div>
                    <div className="font-medium text-sm text-zinc-950">Cash on Delivery</div>
                    <div className="text-xs text-zinc-500">
                      Pay {quote?.cod_advance_percent ?? 0}% advance ({formatINR(quote?.cod_advance ?? 0)}) now · Remaining on delivery
                    </div>
                  </div>
                </label>
              )}

              {/* Store pickup — paid online in full, collected at the store */}
              <label
                className={`flex items-center gap-3.5 rounded-xl border p-4 cursor-pointer transition-all ${
                  pickup ? "border-zinc-950 bg-white shadow-2xs" : "border-black/10 bg-white/60 hover:border-zinc-950/40"
                }`}
              >
                <input
                  type="radio"
                  name="payMethod"
                  value="pickup"
                  checked={pickup}
                  onChange={() => setPayMethod("pickup")}
                  className="accent-zinc-950"
                />
                <div className="size-10 rounded-lg bg-black/[0.04] text-zinc-700 flex items-center justify-center shrink-0">
                  <Store className="size-4" />
                </div>
                <div>
                  <div className="font-medium text-sm text-zinc-950">Store Pickup — Pay Now</div>
                  <div className="text-xs text-zinc-500">No shipping fee · Pay online now, collect from our store within 7 days</div>
                </div>
              </label>
              {pickup && (
                <div className="rounded-xl border border-black/10 bg-black/[0.025] p-4 text-sm">
                  <div className="text-[10px] font-medium tracking-[0.18em] uppercase text-zinc-400 mb-1">Collect From</div>
                  <div className="font-semibold text-zinc-950">STUDIO DENY</div>
                  <div className="text-zinc-600 text-xs mt-0.5">{store?.address ?? "Loading store address…"}</div>
                  {store?.phone && <div className="text-zinc-600 text-xs">{store.phone}</div>}
                  <div className="mt-2 text-xs text-zinc-600">Collect within <span className="font-semibold text-zinc-950">7 days</span> of ordering — show your order number at the store.</div>
                </div>
              )}
            </div>
            <p className="text-[10px] font-medium tracking-[0.18em] uppercase text-zinc-400 mt-4 flex items-center gap-1.5">
              <Lock className="size-3" /> Secured 256-bit TLS
            </p>
          </div>
        </div>

        <aside className="rounded-2xl bg-white/75 backdrop-blur-xl border border-black/8 p-6 sm:p-7 shadow-[0_8px_30px_rgba(0,0,0,0.04)] h-fit lg:sticky lg:top-24">
          <h2 className="font-sans text-xs font-semibold tracking-[0.18em] uppercase text-zinc-950 pb-4 border-b border-black/8">Order Summary</h2>
          <ul className="space-y-3.5 max-h-72 overflow-y-auto pt-4">
            {items.map((it, idx) => (
              <li key={it.product.slug + it.size} className="flex gap-3 text-sm items-center">
                <div className="w-12 h-14 rounded-lg bg-black/[0.04] overflow-hidden shrink-0">
                  <img src={thumbImage(it.product.image, 192)} alt="" width={48} height={56} loading="lazy" decoding="async" className="w-full h-full object-cover" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="truncate text-xs font-medium text-zinc-900">{it.product.name}</div>
                  <div className="text-[11px] text-zinc-500 mt-0.5">{it.size} × {it.qty}</div>
                </div>
                <div className="text-xs font-medium text-zinc-900">{formatINR((quote?.lines[idx]?.slug === it.product.slug ? quote.lines[idx].price : it.product.price) * it.qty)}</div>
              </li>
            ))}
          </ul>
          {/* Coupon */}
          <div className="border-t border-black/8 mt-4 pt-4">
            {appliedCoupon && quote?.coupon_code ? (
              <div className="flex items-center gap-3 rounded-xl border border-black/15 bg-black/[0.025] px-3.5 py-2.5">
                <Tag className="size-4 shrink-0 text-zinc-700" />
                <div className="flex-1 min-w-0">
                  <div className="text-[11px] tracking-[0.14em] uppercase font-semibold text-zinc-950 truncate">{quote.coupon_code} applied</div>
                  <div className="text-xs text-zinc-500 mt-0.5">You save {formatINR(quote.coupon_discount)}</div>
                </div>
                <button type="button" onClick={() => setCouponSheet(true)} className="text-[11px] font-medium underline underline-offset-4 text-zinc-700 hover:text-zinc-950">
                  Change
                </button>
                <button type="button" onClick={removeCoupon} aria-label="Remove coupon" className="text-zinc-400 hover:text-zinc-950"><X className="size-4" /></button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setCouponSheet(true)}
                className="w-full flex items-center gap-3 rounded-xl border border-black/10 bg-white/70 px-3.5 py-3 text-left hover:border-zinc-950/40 transition-colors"
              >
                <Tag className="size-4 shrink-0 text-zinc-700" />
                <span className="flex-1 min-w-0">
                  <span className="block text-[11px] tracking-[0.14em] uppercase font-semibold text-zinc-950">Apply Coupon</span>
                  <span className="block text-xs text-zinc-500 truncate mt-0.5">
                    {usableCoupons.length > 0
                      ? `${usableCoupons.length} available · save up to ${formatINR(usableCoupons[0].discount)}`
                      : coupons && coupons.length > 0
                        ? `${coupons.length} coupon${coupons.length > 1 ? "s" : ""} · see how to unlock`
                        : "Have a code? Enter it here"}
                  </span>
                </span>
                <ChevronRight className="size-4 shrink-0 text-zinc-400" />
              </button>
            )}
            {couponMsg && !couponSheet && <p className="text-xs text-zinc-700 mt-2">{couponMsg}</p>}
          </div>

          <div className="border-t border-black/8 mt-4 pt-4 space-y-2.5 text-xs">
            {!quote ? (
              <div className="text-zinc-500 text-xs">{quoteFailed ? "Could not price your bag — refresh" : "Pricing…"}</div>
            ) : (
              <>
                <div className="flex justify-between"><span className="text-zinc-500">Subtotal</span><span className="text-zinc-900 font-medium">{formatINR(quote.subtotal)}</span></div>
                {quote.loyalty_discount > 0 && (
                  <div className="flex justify-between text-zinc-900">
                    <span className="flex items-center gap-1"><Sparkles className="size-3" /> {tier.name} −{discountPct}%</span>
                    <span>−{formatINR(quote.loyalty_discount)}</span>
                  </div>
                )}
                {quote.coupon_discount > 0 && (
                  <div className="flex justify-between text-zinc-900">
                    <span className="flex items-center gap-1"><Tag className="size-3" /> {quote.coupon_code}</span>
                    <span>−{formatINR(quote.coupon_discount)}</span>
                  </div>
                )}
                <div className="flex justify-between"><span className="text-zinc-500">Shipping</span><span className="text-zinc-900 font-medium">{quote.shipping === 0 ? (pickup ? "Free · Store Pickup" : "Free") : formatINR(quote.shipping)}</span></div>
                <div className="border-t border-black/8 pt-3 flex justify-between items-baseline">
                  <span className="font-semibold text-zinc-950 text-xs uppercase tracking-[0.12em]">Total</span>
                  <span className="font-semibold text-zinc-950 text-lg">{formatINR(quote.total)}</span>
                </div>
                {payMethod === "cod" && (
                  <div className="rounded-xl border border-black/10 bg-black/[0.025] p-3 mt-2">
                    <div className="flex justify-between text-zinc-950 font-medium">
                      <span>Pay Now (Advance)</span><span>{formatINR(quote.cod_advance)}</span>
                    </div>
                    <div className="flex justify-between text-zinc-500 text-xs mt-1">
                      <span>Pay on Delivery</span><span>{formatINR(quote.total - quote.cod_advance)}</span>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
          <button
            type="submit"
            disabled={paying || !quote}
            className="cta cta-primary rounded-full w-full mt-5 bg-zinc-950 text-white font-medium tracking-[0.16em] text-xs h-12 hover:bg-zinc-800 disabled:opacity-50 transition-colors"
          >
            {paying
              ? "PROCESSING…"
              : !quote
              ? "PRICING…"
              : payMethod === "cod"
              ? `PAY ADVANCE ${formatINR(quote.cod_advance)}`
              : `PAY ${formatINR(quote.total)}`}
          </button>
        </aside>
      </form>
      <CouponSheet
        open={couponSheet}
        onOpenChange={(o) => { setCouponSheet(o); setCouponMsg(null); }}
        coupons={coupons}
        appliedCode={quote?.coupon_code ?? null}
        checkingCode={checkingCode}
        message={couponMsg}
        onApply={applyCoupon}
      />
    </section>
  );
}
