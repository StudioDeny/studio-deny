import { createContext, useContext, useEffect, useRef, useState, useCallback, type ReactNode } from "react";
import { supabase } from "@/lib/supabase";
import { playSuccess } from "@/lib/sfx";
import { toast } from "sonner";
import { launchVenomGrab } from "@/components/layout/VenomGrabOverlay";
import { useAuth } from "@/context/AuthContext";
import { getStoredProduct, type Product } from "@/lib/productsStore";

export type CartItem = {
  product: Product;
  size: string;
  qty: number;
  variantId?: string;
  stock?: number;
};

type CartCtx = {
  items: CartItem[];
  isOpen: boolean;
  open: () => void;
  close: () => void;
  add: (product: Product, size: string, qty?: number, variantId?: string, stock?: number) => void;
  remove: (slug: string, size: string) => void;
  setQty: (slug: string, size: string, qty: number) => void;
  clear: () => void;
  count: number;
  subtotal: number;
};

const Ctx: ReturnType<typeof createContext<CartCtx | null>> =
  ((globalThis as unknown as { __sdCartCtx?: ReturnType<typeof createContext<CartCtx | null>> }).__sdCartCtx ??=
    createContext<CartCtx | null>(null));
const itemKey = (slug: string, size: string) => `${slug}|${size}`;

// Only logged-in users get their cart persisted to Supabase (carts/cart_items
// already exist in the DB but were completely unused) — a guest has no phone
// number to ever notify about an abandoned cart anyway, so there's nothing to
// gain from tracking their cart server-side; it stays plain in-memory state,
// same as before.
async function getOrCreateCartId(userId: string): Promise<string | null> {
  const { data } = await supabase.from("carts").upsert({ user_id: userId }, { onConflict: "user_id" }).select("id").single();
  return data?.id ?? null;
}

function persistUpsertItem(userId: string, variantId: string, qty: number) {
  getOrCreateCartId(userId).then((cartId) => {
    if (!cartId) return;
    supabase.from("cart_items").upsert({ cart_id: cartId, variant_id: variantId, qty }, { onConflict: "cart_id,variant_id" });
  });
}
function persistRemoveItem(userId: string, variantId: string) {
  getOrCreateCartId(userId).then((cartId) => {
    if (!cartId) return;
    supabase.from("cart_items").delete().eq("cart_id", cartId).eq("variant_id", variantId);
  });
}
function persistClear(userId: string) {
  getOrCreateCartId(userId).then((cartId) => {
    if (!cartId) return;
    supabase.from("cart_items").delete().eq("cart_id", cartId);
  });
}

export function CartProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [items, setItems] = useState<CartItem[]>([]);
  const itemsRef = useRef(items);
  itemsRef.current = items;
  const [isOpen, setOpen] = useState(false);
  // Tracks which user's cart has finished loading from Supabase, so a mutation
  // fired mid-hydration (or while logged out) doesn't write through and race
  // the hydration fetch itself.
  const hydratedForRef = useRef<string | null>(null);

  useEffect(() => {
    if (!user) { hydratedForRef.current = null; return; }

    (async () => {
      const { data: cart } = await supabase.from("carts").select("id").eq("user_id", user.id).maybeSingle();
      const dbItems: CartItem[] = [];
      if (cart) {
        const { data: rows } = await supabase.from("cart_items").select("variant_id, qty").eq("cart_id", cart.id);
        for (const row of rows ?? []) {
          const { data: variant } = await supabase
            .from("product_variants")
            .select("product_id, size, stock")
            .eq("id", row.variant_id)
            .maybeSingle();
          if (!variant) continue;
          const product = await getStoredProduct(variant.product_id);
          if (!product || product.storeExclusive) continue;
          dbItems.push({ product, size: variant.size ?? "", qty: row.qty, variantId: row.variant_id, stock: variant.stock });
        }
      }

      setItems((prev) => {
        const dbKeys = new Set(dbItems.map((i) => itemKey(i.product.slug, i.size)));
        // Anything added to this same browser tab before hydration finished
        // (e.g. a guest cart that logged in mid-session) — keep it, and push
        // it into Supabase too so it survives the next refresh.
        const localOnly = prev.filter((p) => !dbKeys.has(itemKey(p.product.slug, p.size)));
        for (const p of localOnly) {
          if (p.variantId) persistUpsertItem(user.id, p.variantId, p.qty);
        }
        return [...dbItems, ...localOnly];
      });
      hydratedForRef.current = user.id;
    })();
  }, [user?.id]);

  const add = useCallback((product: Product, size: string, qty = 1, variantId?: string, stock?: number) => {
    const commitAdd = () => {
      let finalQty = qty;
      setItems((prev) => {
        const i = prev.findIndex((x) => x.product.slug === product.slug && x.size === size);
        if (i >= 0) {
          const next = [...prev];
          const cap = stock ?? next[i].stock;
          const wantedQty = next[i].qty + qty;
          finalQty = cap != null ? Math.min(wantedQty, cap) : wantedQty;
          next[i] = { ...next[i], qty: finalQty, stock: cap };
          return next;
        }
        finalQty = stock != null ? Math.min(qty, stock) : qty;
        return [...prev, { product, size, qty: finalQty, variantId, stock }];
      });
      playSuccess();
      toast.success("Added to bag", { description: `${product.name}${size ? ` · ${size}` : ""}` });
      if (user && hydratedForRef.current === user.id && variantId) persistUpsertItem(user.id, variantId, finalQty);
    };

    launchVenomGrab({
      imgUrl: product.image ?? "",
      onAbsorb: commitAdd,
    });
  }, [user]);

  const remove = useCallback((slug: string, size: string) => {
    const existing = itemsRef.current.find((x) => x.product.slug === slug && x.size === size);
    setItems((p) => p.filter((x) => !(x.product.slug === slug && x.size === size)));
    if (user && hydratedForRef.current === user.id && existing?.variantId) {
      persistRemoveItem(user.id, existing.variantId);
    }
  }, [user]);

  const setQty = useCallback((slug: string, size: string, qty: number) => {
    const existing = itemsRef.current.find((x) => x.product.slug === slug && x.size === size);
    const finalQty = existing
      ? Math.max(1, existing.stock != null ? Math.min(qty, existing.stock) : qty)
      : Math.max(1, qty);
    setItems((p) =>
      p.map((x) => {
        if (x.product.slug !== slug || x.size !== size) return x;
        const clamped = Math.max(1, x.stock != null ? Math.min(qty, x.stock) : qty);
        return { ...x, qty: clamped };
      })
    );
    if (user && hydratedForRef.current === user.id && existing?.variantId) {
      persistUpsertItem(user.id, existing.variantId, finalQty);
    }
  }, [user]);

  const clear = useCallback(() => {
    setItems([]);
    if (user && hydratedForRef.current === user.id) persistClear(user.id);
  }, [user]);

  const count = items.reduce((s, i) => s + i.qty, 0);
  const subtotal = items.reduce((s, i) => s + i.qty * i.product.price, 0);

  return (
    <Ctx.Provider
      value={{
        items, isOpen,
        open: () => setOpen(true),
        close: () => setOpen(false),
        add, remove, setQty, clear,
        count, subtotal,
      }}
    >
      {children}
    </Ctx.Provider>
  );
}

export const useCart = () => {
  const c = useContext(Ctx);
  if (!c) throw new Error("CartProvider missing");
  return c;
};

export const formatINR = (n: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);
