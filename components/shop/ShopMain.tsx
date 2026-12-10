"use client";

/**
 * The public shop for one Page — the link (and subdomain) the owner
 * shares. Its look is the OWNER's choice (Setup → Shop look): hero
 * style, accent colour, card style and photo shape arrive in the
 * shop payload and theme everything below.
 * Retail: gentle product-first cards (photo hero, price with anchor,
 * one honest stock cue, one strong order button) and a COD checkout
 * that lands in the owner's Orders as "Unconfirmed".
 * Wholesale: the same products behind the owner's invitation code —
 * prices arrive from the server only after the code unlocks.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import toast from "react-hot-toast";
import { ApiError } from "@/api-service/interceptor";
import {
  fetchShop,
  fetchShopReviews,
  placeShopCartOrder,
  placeShopOrder,
  postShopReview,
  unlockWholesale,
  type PProduct,
  type PShopInfo,
  type PShopReview,
  type PWholesaleTerms,
} from "@/api-service/api-service";
import { CARD_BG_HEX } from "./card-bg";
import BoutiqueShop from "./BoutiqueShop";

const bdt = (n: number) => `৳${Math.round(n).toLocaleString("en-IN")}`;

function stockCue(p: PProduct): { text: string; out: boolean } {
  if (p.Stock <= 0) return { text: "Out of stock", out: true };
  if (p.Stock <= 5) return { text: `Only ${p.Stock} left`, out: false };
  return { text: "In stock", out: false };
}

/* Variants (owner, 2026-12-04): a clothing product's Size/Color are
   comma lists — the customer picks one of each. A lone "Standard"
   size is the filler default, not a choice. */
function splitOptions(raw?: string): string[] {
  return String(raw || "").split(",").map((x) => x.trim()).filter(Boolean);
}
function sizeOptions(p: PProduct): string[] {
  return splitOptions(p.Size).filter((x) => x.toLowerCase() !== "standard");
}
function colorOptions(p: PProduct): string[] {
  return splitOptions(p.Color);
}

/* Dynamic variant groups (owner, 2026-12-06): a product's OWN groups
   (Weight, Storage, Material…) when it has them; otherwise the legacy
   Size/Colour groups. One resolver for every picker, cart and order. */
export interface VGroup { name: string; options: string[] }
export function variantGroupsOf(p: PProduct): VGroup[] {
  if (p.Variants && p.Variants.length) {
    const own = p.Variants.filter((g) => g.name && g.options && g.options.length).map((g) => ({ name: g.name, options: g.options }));
    if (own.length) return own;
  }
  const groups: VGroup[] = [];
  const sizes = sizeOptions(p);
  if (sizes.length) groups.push({ name: "Size", options: sizes });
  const colors = colorOptions(p);
  if (colors.length) groups.push({ name: "Colour", options: colors });
  return groups;
}
/* "Size M · Ivory" for legacy picks, "Weight: 1kg · Pack: Family" for
   dynamic ones — the label the customer and the owner both read. */
export function pickLabel(p: PProduct, pick: Record<string, string>): string {
  return variantGroupsOf(p)
    .map((g) => {
      const v = pick[g.name];
      if (!v) return "";
      if (p.Variants && p.Variants.length) return `${g.name}: ${v}`;
      return g.name === "Size" ? `Size ${v}` : v;
    })
    .filter(Boolean)
    .join(" · ");
}
/* What travels to the server: dynamic picks as a validated list,
   legacy picks as the size/color fields the server has always read. */
export function orderPickBody(p: PProduct, pick: Record<string, string>): { size?: string; color?: string; variants?: { name: string; option: string }[] } {
  if (p.Variants && p.Variants.length) {
    return { variants: variantGroupsOf(p).map((g) => ({ name: g.name, option: pick[g.name] || g.options[0] })) };
  }
  return { size: pick["Size"], color: pick["Colour"] };
}

function VariantPick({ p, pick, onPick, accent }: {
  p: PProduct; pick: Record<string, string>;
  onPick: (group: string, value: string) => void; accent: string;
}) {
  const groups = variantGroupsOf(p);
  if (!groups.length) return null;
  const chip = (active: boolean) =>
    `flex-none rounded-full px-3 py-1.5 text-[12.5px] font-bold transition ${active ? "text-white" : "border border-line bg-panel text-ink-soft hover:text-ink"}`;
  return (
    <div className="mt-2.5 space-y-2">
      {groups.map((g) => (
        <div key={g.name} className="no-scrollbar flex flex-nowrap items-center gap-1.5 overflow-x-auto sm:flex-wrap sm:overflow-visible">
          <span className="min-w-11 flex-none pr-1 text-[11px] font-bold uppercase tracking-[0.08em] text-ink-faint">{g.name}</span>
          {g.options.map((o) => (
            <button key={o} type="button" aria-pressed={pick[g.name] === o} onClick={() => onPick(g.name, o)} className={chip(pick[g.name] === o)} style={pick[g.name] === o ? { background: accent } : undefined}>{o}</button>
          ))}
        </div>
      ))}
    </div>
  );
}

const ACCENTS: Record<string, { base: string; deep: string }> = {
  navy: { base: "#0b5cad", deep: "#16305e" },
  emerald: { base: "#0e7a4f", deep: "#093f29" },
  rose: { base: "#be3455", deep: "#6d1a30" },
  amber: { base: "#b45309", deep: "#6e3203" },
  violet: { base: "#6d4fc2", deep: "#3a2769" },
};

function Photo({ p, shape, rounded }: { p: PProduct; shape: string; rounded: string }) {
  const frame = `${shape === "square" ? "aspect-square" : "aspect-[4/5]"} w-full ${rounded}`;
  if (p.Photo) {
    return (
      <div className={`${frame} overflow-hidden bg-mist`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={p.Photo} alt={p.Name} className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.04]" loading="lazy" />
      </div>
    );
  }
  return (
    <div className={`flex ${frame} items-center justify-center overflow-hidden bg-mist`}>
      <span className="text-[64px] font-black tracking-tight text-line">{p.Name.charAt(0).toUpperCase()}</span>
    </div>
  );
}

function cardShell(style: string, type = "general"): string {
  if (style === "sharp") return "overflow-hidden rounded-[8px] border border-line bg-panel";
  if (style === "minimal") return "";
  if (type === "beauty") return "overflow-hidden rounded-[28px] bg-panel shadow-[0_12px_40px_rgba(2,12,36,0.08)] ring-1 ring-line";
  return "overflow-hidden rounded-[22px] bg-panel shadow-[0_12px_40px_rgba(2,12,36,0.10)] ring-1 ring-line";
}

function cardBody(style: string): string {
  if (style === "sharp") return "px-4 py-4";
  if (style === "minimal") return "px-1 pt-4";
  return "px-5 py-5";
}

function StockLine({ p, center }: { p: PProduct; center?: boolean }) {
  const cue = stockCue(p);
  const tones = {
    good: { text: "text-good", dot: "bg-good" },
    warn: { text: "text-warn", dot: "bg-warn" },
    bad: { text: "text-bad", dot: "bg-bad" },
  } as const;
  const t = tones[cue.out ? "bad" : p.Stock <= 5 ? "warn" : "good"];
  return (
    <p className={`mt-2 flex items-center gap-1.5 text-[12.5px] font-semibold ${t.text} ${center ? "justify-center" : ""}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${t.dot}`} />
      {cue.text}
    </p>
  );
}

/* Card furniture shared by every shop layout (owner, 2026-12-04):
   the rating the owner sets on the product, the product's own offer
   tag on its photo, and the old price — always crossed and faded
   ("shady"), never competing with the real price. */
function Stars({ rating, center }: { rating?: number; center?: boolean }) {
  if (!rating || rating <= 0) return null;
  const row = (filled: boolean) => (
    <span className="flex w-max gap-[1.5px]" aria-hidden>
      {[0, 1, 2, 3, 4].map((i) => (
        <svg key={i} className="shrink-0" width="13" height="13" viewBox="0 0 24 24" fill={filled ? "#f0a020" : "#d9dfe8"} aria-hidden><path d="M12 2.6l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.5l-5.9 3.1 1.2-6.5L2.5 9.5l6.6-.9z" /></svg>
      ))}
    </span>
  );
  return (
    <span className={`mt-1.5 flex items-center gap-1.5 ${center ? "justify-center" : ""}`} role="img" aria-label={`Rated ${rating} out of 5`}>
      <span className="relative inline-flex">
        {row(false)}
        <span className="absolute inset-0 overflow-hidden" style={{ width: `${Math.min(100, (rating / 5) * 100)}%` }}>{row(true)}</span>
      </span>
      <span className="tnum text-[12px] font-bold text-ink-soft">{rating.toFixed(1)}</span>
    </span>
  );
}

function OfferTag({ tag }: { tag?: string }) {
  if (!tag) return null;
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-[#f59e0b] px-2 py-[3px] text-[10.5px] font-black uppercase tracking-[0.04em] text-white shadow-sm">
      <svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d="M20.6 13.4L11 3.8A2 2 0 0 0 9.6 3.2H4a1 1 0 0 0-1 1v5.6c0 .5.2 1 .6 1.4l9.6 9.6a2 2 0 0 0 2.8 0l4.6-4.6a2 2 0 0 0 0-2.8zM6.5 8A1.5 1.5 0 1 1 8 6.5 1.5 1.5 0 0 1 6.5 8z" /></svg>
      {tag}
    </span>
  );
}

function OldPrice({ value, className = "" }: { value: number; className?: string }) {
  return <span className={`tnum font-medium text-ink-faint line-through decoration-[1.5px] opacity-70 ${className}`}>{bdt(value)}</span>;
}

function SectionHead({ count }: { count: number }) {
  return (
    <div className="mb-5 flex items-baseline gap-3">
      <h2 className="text-[19px] font-extrabold tracking-tight text-navy-deep">Our products</h2>
      <span className="tnum text-[13px] font-semibold text-ink-faint">{count} {count === 1 ? "item" : "items"}</span>
      <span className="h-px flex-1 self-center bg-line" aria-hidden />
    </div>
  );
}

interface OrderDraft {
  product: PProduct;
  wholesale: boolean;
  qty: number;
}

export default function ShopMain({ slug }: { slug: string }) {
  const [shop, setShop] = useState<PShopInfo | null>(null);
  const [products, setProducts] = useState<PProduct[]>([]);
  const [missing, setMissing] = useState(false);
  const [mode, setMode] = useState<"retail" | "wholesale">("retail");
  const [code, setCode] = useState("");
  const [unlocking, setUnlocking] = useState(false);
  const [wsTerms, setWsTerms] = useState<PWholesaleTerms | null>(null);
  const [wsProducts, setWsProducts] = useState<PProduct[]>([]);
  const [draft, setDraft] = useState<OrderDraft | null>(null);
  const [form, setForm] = useState({ name: "", phone: "", address: "", area: "inside" as "inside" | "outside" });
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [placing, setPlacing] = useState(false);
  const [done, setDone] = useState<{ orderId: string; total: number } | null>(null);
  const [query, setQuery] = useState("");
  /* Shop cart (owner's reference cards, 2026-12-04): visitors collect
     retail products and check out ONCE — one order, priced by the
     server from the catalogue. */
  const [cart, setCart] = useState<Record<string, { qty: number; picks: Record<string, string> }>>({});
  const [cartOpen, setCartOpen] = useState(false);
  const [activeCat, setActiveCat] = useState("All");
  /* Fashion detail view (owner's reference pages, 2026-12-05): tapping
     a fashion card's photo or name opens the full product view. */
  const [detail, setDetail] = useState<PProduct | null>(null);
  const detailRef = useRef<HTMLElement | null>(null);
  const [wish, setWish] = useState<Set<string>>(new Set());
  const openDetail = (p: PProduct) => {
    setDetail(p);
    setTimeout(() => detailRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 60);
  };
  const toggleWish = (id: string) =>
    setWish((w) => { const n = new Set(w); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  /* The customer's size/colour pick per product (card + checkout share it). */
  const [sel, setSel] = useState<Record<string, Record<string, string>>>({});
  const pickOf = (p: PProduct): Record<string, string> => {
    const cur = sel[p.ID] || {};
    const out: Record<string, string> = {};
    for (const g of variantGroupsOf(p)) {
      out[g.name] = cur[g.name] && g.options.includes(cur[g.name]) ? cur[g.name] : g.options[0];
    }
    return out;
  };
  const onPick = (p: PProduct) => (group: string, value: string) =>
    setSel((m) => ({ ...m, [p.ID]: { ...m[p.ID], [group]: value } }));
  const cartRef = useRef<HTMLElement | null>(null);
  /* Hero slider (owner, 2026-12-03): with 2+ hero photos the hero is a
     swipeable slider that also moves by itself every 4.5s, until the
     visitor touches it — then it stays in their hands. */
  const heroTrack = useRef<HTMLDivElement | null>(null);
  const heroIdxRef = useRef(0);
  const [heroIdx, setHeroIdx] = useState(0);
  const [heroTouched, setHeroTouched] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const j = await fetchShop(slug);
        setShop(j.shop);
        setProducts(j.products);
      } catch {
        setMissing(true);
      }
    })();
  }, [slug]);

  /* Customer reviews wall (owner, 2026-12-05): website reviews +
     Facebook reviews from the server, shown only when the owner
     turned the section on in the Website tab. */
  const [reviews, setReviews] = useState<PShopReview[]>([]);
  const [revFormOpen, setRevFormOpen] = useState(false);
  const [revDraft, setRevDraft] = useState({ name: "", role: "", rating: 5, text: "" });
  const [revErrors, setRevErrors] = useState<Record<string, string>>({});
  const [revBusy, setRevBusy] = useState(false);
  const [revDot, setRevDot] = useState(0);
  useEffect(() => {
    if (!shop?.reviewsEnabled) return;
    let alive = true;
    fetchShopReviews(slug).then((r) => { if (alive) setReviews(r); }).catch(() => {});
    return () => { alive = false; };
  }, [shop?.reviewsEnabled, slug]);

  const submitReview = async () => {
    setRevBusy(true); setRevErrors({});
    try {
      await postShopReview(slug, revDraft);
      setReviews((r) => [{ id: `local-${Date.now()}`, ...revDraft, createdAt: new Date().toISOString(), source: "website" as const, picture: "" }, ...r].slice(0, shop?.reviewsCount || 6));
      setRevDraft({ name: "", role: "", rating: 5, text: "" });
      setRevFormOpen(false);
      toast.success("Thank you! Your review is live.");
    } catch (err) {
      if (err instanceof ApiError && err.fieldErrors) setRevErrors(err.fieldErrors);
      toast.error(err instanceof ApiError ? err.message : "Could not post your review. Please try again.");
    } finally { setRevBusy(false); }
  };

  const deliveryFor = useMemo(() => {
    if (!shop || !draft) return 0;
    const unit = draft.wholesale ? draft.product.WholesalePrice || 0 : draft.product.Price;
    const sub = unit * draft.qty;
    if (shop.freeDeliveryAbove > 0 && sub >= shop.freeDeliveryAbove) return 0;
    return form.area === "outside" ? shop.deliveryOutside : shop.deliveryInside;
  }, [shop, draft, form.area]);

  const cartItems = useMemo(() => {
    if (mode !== "retail") return [] as { key: string; p: PProduct; qty: number; picks: Record<string, string>; label: string }[];
    return Object.entries(cart)
      .map(([key, v]) => {
        const p = products.find((x) => x.ID === key.split("|")[0]);
        return { key, p, qty: v.qty, picks: v.picks || {}, label: p ? pickLabel(p, v.picks || {}) : "" };
      })
      .filter((x): x is { key: string; p: PProduct; qty: number; picks: Record<string, string>; label: string } => !!x.p && x.qty > 0);
  }, [cart, products, mode]);
  const cartCount = cartItems.reduce((a, x) => a + x.qty, 0);
  const cartSubtotal = cartItems.reduce((a, x) => a + x.p.Price * x.qty, 0);
  const cartDelivery = !shop || cartItems.length === 0 ? 0 : shop.freeDeliveryAbove > 0 && cartSubtotal >= shop.freeDeliveryAbove ? 0 : form.area === "outside" ? shop.deliveryOutside : shop.deliveryInside;
  function addToCart(p: PProduct, explicitPick?: Record<string, string>) {
    const pick = explicitPick || pickOf(p);
    const key = `${p.ID}|${pickLabel(p, pick)}`;
    setCart((c) => ({ ...c, [key]: { qty: (c[key]?.qty || 0) + 1, picks: pick } }));
    toast.success(`${p.Name} — added to your cart`);
  }

  /* Hero photos + card colours live ABOVE the early returns below —
     hooks must run in the same order on every render (shop is null
     on the first paint). */
  const heroImages = !shop ? [] : shop.heroImages && shop.heroImages.length ? shop.heroImages : shop.cover ? [shop.cover] : [];
  const cardHex = (p: PProduct) => CARD_BG_HEX[p.CardBg || shop?.cardBg || ""] as string | undefined;
  /* The tag on a product's photo: its own tag wins; otherwise the
     shop-wide tag the owner set for every product. */
  const tagOf = (p: PProduct) => p.OfferTag || shop?.offerTag || undefined;
  const heroGo = (i: number) => {
    const t = heroTrack.current;
    if (!t) return;
    const n = heroImages.length || 1;
    const idx = ((i % n) + n) % n;
    t.scrollTo({ left: idx * t.clientWidth, behavior: "smooth" });
  };
  useEffect(() => {
    if (heroImages.length < 2 || heroTouched) return;
    if (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => heroGo(heroIdxRef.current + 1), 4500);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [heroImages.length, heroTouched]);

  async function onUnlock() {
    if (!code.trim()) return;
    setUnlocking(true);
    try {
      const j = await unlockWholesale(slug, code.trim());
      setWsTerms(j.terms);
      setWsProducts(j.products);
      toast.success("Wholesale prices unlocked");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "That code did not match.");
    } finally {
      setUnlocking(false);
    }
  }

  async function onPlace() {
    if (!draft || !shop) return;
    setPlacing(true);
    setFieldErrors({});
    try {
      const order = await placeShopOrder(slug, {
        name: form.name.trim(),
        phone: form.phone.trim(),
        address: form.address.trim(),
        productId: draft.product.ID,
        qty: draft.qty,
        ...(draft.wholesale ? {} : orderPickBody(draft.product, pickOf(draft.product))),
        area: form.area,
        wholesale: draft.wholesale,
        code: draft.wholesale ? code.trim() : undefined,
      });
      setDone({ orderId: order.orderId, total: order.total });
      setDraft(null);
    } catch (err) {
      if (err instanceof ApiError) {
        toast.error(err.message);
        if (err.fieldErrors) setFieldErrors(err.fieldErrors);
      } else {
        toast.error("Could not place the order. Please try again.");
      }
    } finally {
      setPlacing(false);
    }
  }

  async function onPlaceCart() {
    if (!shop || cartItems.length === 0) return;
    setPlacing(true);
    setFieldErrors({});
    try {
      const order = await placeShopCartOrder(slug, {
        name: form.name.trim(),
        phone: form.phone.trim(),
        address: form.address.trim(),
        area: form.area,
        items: cartItems.map((x) => ({ productId: x.p.ID, qty: x.qty, ...orderPickBody(x.p, x.picks) })),
      });
      setDone({ orderId: order.orderId, total: order.total });
      setCart({});
      setCartOpen(false);
    } catch (err) {
      if (err instanceof ApiError) {
        toast.error(err.message);
        if (err.fieldErrors) setFieldErrors(err.fieldErrors);
      } else {
        toast.error("Could not place the order. Please try again.");
      }
    } finally {
      setPlacing(false);
    }
  }

  if (missing) {
    return (
      <div className="mx-auto max-w-[640px] px-4 py-24 text-center">
        <h1 className="text-[26px] font-black tracking-[-0.02em] text-navy-deep">This shop is not here</h1>
        <p className="mt-2 text-[15px] text-ink-soft">The link may be wrong, or the shop is not open yet.</p>
      </div>
    );
  }
  if (!shop) {
    return <div className="mx-auto max-w-[1100px] px-4 py-24 text-[15px] text-ink-soft">Opening the shop…</div>;
  }

  const inputCls = "w-full rounded-[10px] border border-line bg-panel px-3 py-2.5 text-[14.5px] text-ink placeholder:text-ink-faint focus:border-accent focus:outline-none";
  const errCls = "mt-1 text-[12.5px] font-medium text-bad";

  /* The owner's chosen look (Setup → Website) */
  const acc = ACCENTS[shop.accent || "navy"] || ACCENTS.navy;
  const isBoutique = shop.template === "boutique" && mode === "retail";
  const heroStyle = shop.heroStyle === "clean" ? "clean" : "cover";
  const cardStyle = shop.cardStyle || "soft";
  const photoShape = shop.photoShape || "portrait";
  const heroLine = shop.tagline || shop.description;
  /* Trade templates: each kind of shop presents its goods its own way */
  const shopType = shop.type || "general";
  const isGrocery = shopType === "grocery";
  const isFashion = shopType === "fashion";
  const isGadgets = shopType === "gadgets";
  const useList = isGrocery || cardStyle === "bazaar"; // bazaar list cards: grocery always, any shop by choice
  const centered = shopType === "beauty";
  const effCardStyle = shopType === "craft" ? "sharp" : shopType === "beauty" ? "soft" : cardStyle;
  const effPhotoShape = shopType === "beauty" ? "portrait" : shopType === "craft" || shopType === "plants" ? "square" : photoShape;
  /* Category filter (owner, 2026-12-05): the owner's created
     categories that actually hold products become the shop's filter
     row; every retail template renders the filtered list. */
  const shopCats = (shop.categories || []).filter((c) => products.some((p) => p.Category === c));
  const visibleProducts = activeCat === "All" ? products : products.filter((p) => p.Category === activeCat);
  const shown = query.trim() ? visibleProducts.filter((p) => p.Name.toLowerCase().includes(query.trim().toLowerCase())) : visibleProducts;

  /* Subscription ended — the shop is closed (owner, 2026-12-04).
     Visitors see a polite closed notice, never the catalogue. */
  if (shop.closed) {
    return (
      <div className="mx-auto max-w-[1100px] px-4 py-10 sm:px-6" style={{ "--acc": acc.base, "--acc-deep": acc.deep } as React.CSSProperties}>
        <header className="rounded-[24px] px-5 py-12 text-center" style={{ background: `color-mix(in srgb, ${acc.base} 9%, transparent)` }}>
          {shop.picture && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={shop.picture} alt="" className="mx-auto mb-3 h-14 w-14 rounded-full object-cover ring-1 ring-line" />
          )}
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em]" style={{ color: acc.base }}>Shop</p>
          <h1 className="mt-1.5 text-[28px] font-black tracking-[-0.02em] text-navy-deep sm:text-[32px]">{shop.name}</h1>
          <p className="mx-auto mt-3 max-w-[46ch] text-[15px] leading-relaxed text-ink-soft">
            This shop is temporarily closed. Please check back soon — or message the shop on Facebook and they will help you there.
          </p>
        </header>
        <footer className="mt-12 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4 text-[12.5px] text-ink-faint">
          <span>{shop.name} · Cash on delivery</span>
          <a href="https://app.gomostha.com" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 font-semibold text-ink-soft transition hover:text-ink">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/gomostha-logo.svg" alt="" className="h-4 w-4 rounded-[4px]" />
            Powered by gomostha
          </a>
        </footer>
      </div>
    );
  }

  return (
    <>
      {isBoutique ? (
        <BoutiqueShop
          shop={shop}
          products={products}
          reviews={reviews}
          cartCount={cartCount}
          onAdd={(p, pick) => addToCart(p, pick)}
          onOrder={(p, pick) => { if (pick) setSel((m) => ({ ...m, [p.ID]: { ...m[p.ID], ...pick } })); setDraft({ product: p, wholesale: false, qty: 1 }); }}
          onOpenCart={() => setCartOpen(true)}
          onReviewsChange={setReviews}
        />
      ) : (
        <div className="mx-auto max-w-[1100px] px-4 py-10 sm:px-6" style={{ "--acc": acc.base, "--acc-deep": acc.deep } as React.CSSProperties}>
      {/* Shop hero — photos make a slider; otherwise the owner's chosen style */}
      {heroImages.length > 0 ? (
        <header className="relative overflow-hidden rounded-[24px] bg-[var(--acc-deep)]">
          <div
            ref={heroTrack}
            className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto"
            onScroll={(e) => {
              const t = e.currentTarget;
              const i = Math.round(t.scrollLeft / Math.max(1, t.clientWidth));
              heroIdxRef.current = i;
              setHeroIdx(i);
            }}
            onPointerDown={() => setHeroTouched(true)}
            onTouchStart={() => setHeroTouched(true)}
            aria-label={`${shop.name} photos`}
          >
            {heroImages.map((u, i) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={i} src={u} alt="" className="h-[290px] w-full flex-none snap-center object-cover sm:h-[340px]" loading={i === 0 ? "eager" : "lazy"} />
            ))}
          </div>
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/65 via-black/20 to-black/5" />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 px-5 pb-6 sm:px-7">
            <div className="flex items-center gap-3.5">
              {shop.picture && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={shop.picture} alt="" className="h-12 w-12 flex-none rounded-full object-cover ring-2 ring-white/60" />
              )}
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-white/70">Shop</p>
                <h1 className="mt-1 text-[30px] font-black leading-tight tracking-[-0.02em] text-white sm:text-[36px]">{shop.name}</h1>
              </div>
            </div>
            {heroLine && <p className="mt-2 max-w-[56ch] text-[15px] leading-relaxed text-white/85">{heroLine}</p>}
          </div>
          {heroImages.length > 1 && (
            <div className="absolute bottom-3 right-5 flex gap-1.5 sm:right-7">
              {heroImages.map((_, i) => (
                <button key={i} type="button" aria-label={`Hero photo ${i + 1}`} onClick={() => { setHeroTouched(true); heroGo(i); }} className={`h-1.5 rounded-full transition-all ${i === heroIdx ? "w-5 bg-white" : "w-1.5 bg-white/50"}`} />
              ))}
            </div>
          )}
        </header>
      ) : heroStyle === "cover" ? (
        <header className="relative overflow-hidden rounded-[24px] bg-[var(--acc-deep)]">
          <div className="absolute inset-0" style={{ background: `linear-gradient(125deg, ${acc.deep} 0%, ${acc.base} 92%)` }} />
          <div className="relative px-5 pb-6 pt-16 sm:px-7 sm:pt-24">
            <div className="flex items-center gap-3.5">
              {shop.picture && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={shop.picture} alt="" className="h-12 w-12 flex-none rounded-full object-cover ring-2 ring-white/60" />
              )}
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-white/70">Shop</p>
                <h1 className="mt-1 text-[30px] font-black leading-tight tracking-[-0.02em] text-white sm:text-[36px]">{shop.name}</h1>
              </div>
            </div>
            {heroLine && <p className="mt-2 max-w-[56ch] text-[15px] leading-relaxed text-white/85">{heroLine}</p>}
          </div>
        </header>
      ) : (
        <header className="rounded-[24px] px-5 py-7 sm:px-7" style={{ background: `color-mix(in srgb, ${acc.base} 9%, transparent)` }}>
          <div className="flex items-center gap-3.5">
            {shop.picture && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={shop.picture} alt="" className="h-12 w-12 flex-none rounded-full object-cover ring-1 ring-line" />
            )}
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em]" style={{ color: acc.base }}>Shop</p>
              <h1 className="mt-1 text-[30px] font-black leading-tight tracking-[-0.02em] text-navy-deep sm:text-[36px]">{shop.name}</h1>
            </div>
          </div>
          {heroLine && <p className="mt-1.5 max-w-[56ch] text-[15.5px] leading-relaxed text-ink-soft">{heroLine}</p>}
          {shop.tagline && shop.description && shop.description !== shop.tagline && (
            <p className="mt-1 max-w-[62ch] text-[14px] leading-relaxed text-ink-faint">{shop.description}</p>
          )}
        </header>
      )}

      {/* Offer tags — the owner's own offers, as their own section */}
      {shop.offers && shop.offers.length > 0 && (
        <section className="mt-4 rounded-[18px] px-5 py-4" style={{ background: `color-mix(in srgb, ${acc.base} 10%, transparent)` }} aria-label="Offers">
          <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em]" style={{ color: acc.base }}>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M12.6 2.9 21 11.3a2 2 0 0 1 0 2.8l-6.9 6.9a2 2 0 0 1-2.8 0L2.9 12.6A2 2 0 0 1 2.3 11.2V4.5a2 2 0 0 1 2-2h6.7a2 2 0 0 1 1.6.4z" /><circle cx="7.5" cy="7.5" r="1" fill="currentColor" /></svg>
            Offers
          </p>
          <ul className="mt-2 space-y-1.5">
            {shop.offers.map((o, i) => (
              <li key={i} className="flex items-baseline gap-2 text-[14.5px] font-bold leading-snug text-ink">
                <span className="h-1.5 w-1.5 flex-none translate-y-[-2px] rounded-full" style={{ background: acc.base }} aria-hidden />
                {o}
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Delivery facts — gentle chips */}
      <div className="mt-4 flex flex-wrap gap-2 text-[12.5px]">
        <span className="rounded-full bg-mist px-3 py-1.5"><span className="text-ink-faint">Inside Dhaka </span><span className="font-semibold text-ink">{bdt(shop.deliveryInside)}{shop.deliveryEtaInside ? ` · ${shop.deliveryEtaInside}` : ""}</span></span>
        <span className="rounded-full bg-mist px-3 py-1.5"><span className="text-ink-faint">Outside Dhaka </span><span className="font-semibold text-ink">{bdt(shop.deliveryOutside)}{shop.deliveryEtaOutside ? ` · ${shop.deliveryEtaOutside}` : ""}</span></span>
        {shop.freeDeliveryAbove > 0 && (
          <span className="rounded-full bg-mist px-3 py-1.5"><span className="text-ink-faint">Free delivery </span><span className="font-semibold text-good">over {bdt(shop.freeDeliveryAbove)}</span></span>
        )}
        <span className="rounded-full bg-mist px-3 py-1.5"><span className="text-ink-faint">Payment </span><span className="font-semibold text-ink">Cash on delivery</span></span>
      </div>

      {/* Category filter — the owner's created categories */}
      {mode === "retail" && shopCats.length > 0 && (
        <div className="no-scrollbar -mx-4 mt-6 flex gap-2 overflow-x-auto px-4" role="tablist" aria-label="Product categories">
          {["All", ...shopCats].map((c) => (
            <button key={c} type="button" role="tab" aria-selected={activeCat === c} onClick={() => setActiveCat(c)} className={`flex-none whitespace-nowrap rounded-full px-4 py-2 text-[13.5px] font-bold transition ${activeCat === c ? "bg-[var(--acc)] text-white" : "border border-line bg-panel text-ink-soft hover:text-ink"}`}>
              {c}
            </button>
          ))}
        </div>
      )}
      {mode === "retail" && activeCat !== "All" && visibleProducts.length === 0 && (
        <p className="mt-8 text-[15px] text-ink-soft">No products in “{activeCat}” yet.</p>
      )}

      {/* Mode switch */}
      {shop.wholesaleEnabled && (
        <div className="mt-6 inline-flex rounded-full bg-mist p-1" role="tablist" aria-label="Catalogue">
          {(["retail", "wholesale"] as const).map((m) => (
            <button key={m} role="tab" aria-selected={mode === m} onClick={() => setMode(m)} className={`rounded-full px-4 py-1.5 text-[13.5px] font-bold capitalize ${mode === m ? "bg-panel text-ink shadow-none ring-1 ring-line" : "text-ink-soft"}`}>
              {m}
            </button>
          ))}
        </div>
      )}

        </div>
      )}
      {(done || draft || (cartOpen && cartItems.length > 0) || cartCount > 0) && (
        <div className="mx-auto w-full max-w-[1100px] px-4 pb-10 sm:px-6">
      {isBoutique && (draft || (cartOpen && cartItems.length > 0)) && (
        <button type="button" aria-label="Close panel" onClick={() => { setDraft(null); setCartOpen(false); }} className="fixed inset-0 z-[60] cursor-default bg-black/50" />
      )}
      {/* Order success */}
      {done && (
        <div className={isBoutique ? "fixed inset-x-3 top-3 z-[70] mx-auto w-auto max-w-[560px] rounded-[14px] border border-good bg-panel px-5 py-4 shadow-2xl" : "mt-6 rounded-[14px] border border-good bg-panel px-5 py-4"}>
          <p className="text-[15.5px] font-bold text-ink">Order received — {done.orderId}</p>
          <p className="mt-1 text-[14px] text-ink-soft">
            Total {bdt(done.total)}, cash on delivery. The shop will confirm your order shortly — keep your phone nearby.
          </p>
          <button onClick={() => setDone(null)} className="mt-2 text-[13.5px] font-bold text-accent">Continue shopping</button>
        </div>
      )}

      {/* Checkout panel */}
      {draft && (
        <section className={isBoutique ? "fixed inset-x-3 top-[3vh] z-[70] mx-auto max-h-[94vh] w-auto max-w-[620px] overflow-y-auto rounded-[14px] border border-line bg-panel px-5 py-5 shadow-2xl" : "mt-6 rounded-[14px] border border-line bg-panel px-5 py-5"} aria-label="Checkout">
          <div className="flex items-start gap-3.5">
            {draft.product.Photo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={draft.product.Photo} alt="" className="h-16 w-16 flex-none rounded-[12px] object-cover ring-1 ring-line" />
            ) : (
              <span className="flex h-16 w-16 flex-none items-center justify-center rounded-[12px] bg-mist text-[22px] font-black text-ink-faint">{draft.product.Name.charAt(0).toUpperCase()}</span>
            )}
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-ink-faint">Your order</p>
              <h2 className="mt-0.5 text-[17px] font-extrabold leading-snug text-navy-deep">{draft.product.Name}</h2>
              <p className="mt-0.5 text-[13.5px] text-ink-soft">
                {draft.wholesale ? <>Wholesale {bdt(draft.product.WholesalePrice || 0)} / piece · min {draft.product.MOQ || 1}</> : <>{bdt(draft.product.Price)} / piece</>}
                {draft.wholesale ? <>{draft.product.Size ? ` · ${draft.product.Size}` : ""}{draft.product.Color ? ` · ${draft.product.Color}` : ""}</> : (() => { const lbl = pickLabel(draft.product, pickOf(draft.product)); return lbl ? <> · {lbl}</> : null; })()}
              </p>
            </div>
            <button onClick={() => setDraft(null)} aria-label="Close" className="flex h-9 w-9 flex-none items-center justify-center rounded-full bg-mist text-[15px] font-bold text-ink-soft transition hover:text-ink">✕</button>
          </div>
          {!draft.wholesale && (
            <div className="mt-3.5">
              <VariantPick p={draft.product} pick={pickOf(draft.product)} onPick={onPick(draft.product)} accent={acc.base} />
            </div>
          )}
          {!draft.wholesale && draft.product.Description && (
            <p className="mt-3.5 rounded-[12px] bg-mist px-4 py-3 text-[13.5px] leading-relaxed text-ink-soft">{draft.product.Description}</p>
          )}
          <div className="mt-5 grid min-w-0 grid-cols-1 gap-4 [&>*]:min-w-0 md:grid-cols-[1fr_300px]">
            <div className="grid min-w-0 grid-cols-1 content-start gap-3 [&>*]:min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-ink-faint">Delivery details</p>
              <div className="grid min-w-0 grid-cols-1 gap-3 [&>*]:min-w-0 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-[13px] font-semibold text-ink" htmlFor="co-name">Your name</label>
                  <input id="co-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={`${inputCls} ${fieldErrors.name ? "border-bad" : ""}`} autoComplete="name" />
                  {fieldErrors.name && <p className={errCls}>{fieldErrors.name}</p>}
                </div>
                <div>
                  <label className="mb-1.5 block text-[13px] font-semibold text-ink" htmlFor="co-phone">Phone</label>
                  <input id="co-phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className={`${inputCls} ${fieldErrors.phone ? "border-bad" : ""}`} inputMode="tel" autoComplete="tel" placeholder="01XXXXXXXXX" />
                  {fieldErrors.phone && <p className={errCls}>{fieldErrors.phone}</p>}
                </div>
              </div>
              <div>
                <label className="mb-1.5 block text-[13px] font-semibold text-ink" htmlFor="co-address">Full delivery address</label>
                <textarea id="co-address" rows={2} value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className={`${inputCls} ${fieldErrors.address ? "border-bad" : ""}`} />
                {fieldErrors.address && <p className={errCls}>{fieldErrors.address}</p>}
              </div>
              <div>
                <span className="mb-1.5 block text-[13px] font-semibold text-ink">Delivery area</span>
                <div className="inline-flex rounded-full bg-mist p-1">
                  {(["inside", "outside"] as const).map((a) => (
                    <button key={a} onClick={() => setForm({ ...form, area: a })} className={`rounded-full px-4 py-1.5 text-[13px] font-bold ${form.area === a ? "bg-panel text-ink ring-1 ring-line" : "text-ink-soft"}`}>
                      {a === "inside" ? "Inside Dhaka" : "Outside Dhaka"}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <div className="rounded-[14px] bg-mist px-4 py-4 text-[14px]">
              <p className="mb-3 text-[11px] font-bold uppercase tracking-[0.14em] text-ink-faint">Order summary</p>
              <div className="flex items-center justify-between">
                <span className="text-ink-soft">Quantity</span>
                <span className="inline-flex items-center gap-2">
                  <button aria-label="Less" onClick={() => setDraft({ ...draft, qty: Math.max(draft.wholesale ? draft.product.MOQ || 1 : 1, draft.qty - 1) })} className="h-7 w-7 rounded-full border border-line bg-panel font-bold text-ink">−</button>
                  <span className="tnum w-8 text-center font-bold text-ink">{draft.qty}</span>
                  <button aria-label="More" onClick={() => setDraft({ ...draft, qty: draft.qty + 1 })} className="h-7 w-7 rounded-full border border-line bg-panel font-bold text-ink">+</button>
                </span>
              </div>
              <dl className="mt-3 space-y-1.5 border-t border-line pt-3">
                <div className="flex justify-between"><dt className="text-ink-soft">Products</dt><dd className="tnum font-semibold text-ink">{bdt((draft.wholesale ? draft.product.WholesalePrice || 0 : draft.product.Price) * draft.qty)}</dd></div>
                <div className="flex justify-between"><dt className="text-ink-soft">Delivery</dt><dd className="tnum font-semibold text-ink">{deliveryFor === 0 ? "Free" : bdt(deliveryFor)}</dd></div>
                <div className="flex justify-between border-t border-line pt-2.5 text-[16px]"><dt className="font-bold text-ink">Pay on delivery</dt><dd className="tnum font-black text-ink">{bdt((draft.wholesale ? draft.product.WholesalePrice || 0 : draft.product.Price) * draft.qty + deliveryFor)}</dd></div>
              </dl>
              <button onClick={onPlace} disabled={placing || !form.name.trim() || !form.phone.trim() || !form.address.trim()} className="mt-4 w-full rounded-full bg-[var(--acc)] px-5 py-3.5 text-[15px] font-bold text-white shadow-sm transition hover:opacity-90 disabled:opacity-50">
                {placing ? "Placing…" : "Place order — cash on delivery"}
              </button>
              <p className="mt-2.5 flex items-center justify-center gap-1.5 text-center text-[12.5px] text-ink-faint">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden><path d="M12 3l7 3v5c0 5-3.5 8-7 10-3.5-2-7-5-7-10V6z" /><path d="M9 12l2 2 4-4" /></svg>
                No advance payment. The shop confirms before shipping.
              </p>
            </div>
          </div>
        </section>
      )}

      {/* Cart checkout — the whole basket placed as ONE order */}
      {mode === "retail" && cartOpen && cartItems.length > 0 && (
        <section ref={cartRef} className={isBoutique ? "fixed inset-x-3 bottom-[3vh] z-[70] mx-auto max-h-[88vh] w-auto max-w-[880px] overflow-y-auto rounded-[14px] border border-line bg-panel px-5 py-5 shadow-2xl" : "mt-6 rounded-[14px] border border-line bg-panel px-5 py-5"} aria-label="Your cart">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-[17px] font-extrabold text-navy-deep">Your cart</h2>
              <p className="mt-0.5 text-[13.5px] text-ink-soft">{cartCount} item{cartCount > 1 ? "s" : ""} — one order, cash on delivery.</p>
            </div>
            <button onClick={() => setCartOpen(false)} className="text-[13px] font-bold text-ink-soft hover:text-ink">Close</button>
          </div>
          <div className="mt-4 grid min-w-0 grid-cols-1 gap-4 [&>*]:min-w-0 md:grid-cols-[1fr_300px]">
            <div className="grid min-w-0 grid-cols-1 content-start gap-3 [&>*]:min-w-0">
              <ul className="divide-y divide-line rounded-[10px] bg-mist px-4">
                {cartItems.map(({ key, p, qty, label }) => (
                  <li key={key} className="py-3">
                    <div className="flex items-start justify-between gap-3">
                      <p className="min-w-0 text-[14.5px] font-bold leading-snug text-ink">{p.Name}</p>
                      <button aria-label={`Remove ${p.Name} from cart`} onClick={() => setCart((c) => { const n = { ...c }; delete n[key]; return n; })} className="flex-none text-[13px] font-bold text-bad">Remove</button>
                    </div>
                    {label && <p className="mt-0.5 text-[12.5px] font-semibold text-ink-soft">{label}</p>}
                    <div className="mt-1.5 flex items-center justify-between gap-3">
                      <span className="tnum text-[12.5px] text-ink-faint">{bdt(p.Price)} each</span>
                      <span className="inline-flex flex-none items-center gap-2">
                        <button aria-label="Less" onClick={() => setCart((c) => ({ ...c, [key]: { ...c[key], qty: Math.max(0, qty - 1) } }))} className="h-7 w-7 rounded-full border border-line bg-panel font-bold text-ink">−</button>
                        <span className="tnum w-7 text-center font-bold text-ink">{qty}</span>
                        <button aria-label="More" onClick={() => setCart((c) => ({ ...c, [key]: { ...c[key], qty: qty + 1 } }))} className="h-7 w-7 rounded-full border border-line bg-panel font-bold text-ink">+</button>
                      </span>
                      <span className="tnum flex-none font-bold text-ink">{bdt(p.Price * qty)}</span>
                    </div>
                  </li>
                ))}
              </ul>
              <div className="grid min-w-0 grid-cols-1 gap-3 [&>*]:min-w-0 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-[13px] font-semibold text-ink" htmlFor="cart-name">Your name</label>
                  <input id="cart-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={`${inputCls} ${fieldErrors.name ? "border-bad" : ""}`} autoComplete="name" />
                  {fieldErrors.name && <p className={errCls}>{fieldErrors.name}</p>}
                </div>
                <div>
                  <label className="mb-1.5 block text-[13px] font-semibold text-ink" htmlFor="cart-phone">Phone</label>
                  <input id="cart-phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className={`${inputCls} ${fieldErrors.phone ? "border-bad" : ""}`} inputMode="tel" autoComplete="tel" placeholder="01XXXXXXXXX" />
                  {fieldErrors.phone && <p className={errCls}>{fieldErrors.phone}</p>}
                </div>
              </div>
              <div>
                <label className="mb-1.5 block text-[13px] font-semibold text-ink" htmlFor="cart-address">Full delivery address</label>
                <textarea id="cart-address" rows={2} value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className={`${inputCls} ${fieldErrors.address ? "border-bad" : ""}`} />
                {fieldErrors.address && <p className={errCls}>{fieldErrors.address}</p>}
              </div>
              <div>
                <span className="mb-1.5 block text-[13px] font-semibold text-ink">Delivery area</span>
                <div className="inline-flex rounded-full bg-mist p-1">
                  {(["inside", "outside"] as const).map((a) => (
                    <button key={a} onClick={() => setForm({ ...form, area: a })} className={`rounded-full px-4 py-1.5 text-[13px] font-bold ${form.area === a ? "bg-panel text-ink ring-1 ring-line" : "text-ink-soft"}`}>
                      {a === "inside" ? "Inside Dhaka" : "Outside Dhaka"}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <div className="h-fit rounded-[10px] bg-mist px-4 py-4 text-[14px]">
              <dl className="space-y-1.5">
                <div className="flex justify-between"><dt className="text-ink-soft">Products</dt><dd className="tnum font-semibold text-ink">{bdt(cartSubtotal)}</dd></div>
                <div className="flex justify-between"><dt className="text-ink-soft">Delivery</dt><dd className="tnum font-semibold text-ink">{cartDelivery === 0 ? "Free" : bdt(cartDelivery)}</dd></div>
                <div className="flex justify-between border-t border-line pt-2 text-[15px]"><dt className="font-bold text-ink">Pay on delivery</dt><dd className="tnum font-black text-ink">{bdt(cartSubtotal + cartDelivery)}</dd></div>
              </dl>
              <button onClick={onPlaceCart} disabled={placing || !form.name.trim() || !form.phone.trim() || !form.address.trim()} className="mt-4 w-full rounded-full bg-[var(--acc)] px-5 py-3 text-[15px] font-bold text-white transition hover:opacity-90 disabled:opacity-50">
                {placing ? "Placing…" : "Place order — cash on delivery"}
              </button>
              <p className="mt-2 text-center text-[12.5px] text-ink-faint">No advance payment. The shop confirms before shipping.</p>
            </div>
          </div>
        </section>
      )}
        </div>
      )}

      <div className="mx-auto w-full max-w-[1100px] px-4 sm:px-6">
      {/* Classic catalogue + detail below render ONLY for the classic
          template: BoutiqueShop carries its own product list and
          product view, so rendering these too gave boutique shops
          TWO product lists (owner, 2026-12-07). */}
      {/* FASHION — the owner's reference card (2026-12-04): a wide
          card, the WHOLE photo on the left — never cropped — with
          the details on the right */}
      {!isBoutique && mode === "retail" && isFashion && detail && (
        <section ref={detailRef} className="mt-10 scroll-mt-4" aria-label="Product details">
          <div className="grid gap-8 md:grid-cols-2">
            <div className="relative aspect-[3/4] bg-[#f6f6f6]">
              {detail.Photo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={detail.Photo} alt={detail.Name} className="absolute inset-0 h-full w-full object-contain p-8" />
              ) : (
                <span className="absolute inset-0 flex items-center justify-center text-[72px] font-black text-line">{detail.Name.charAt(0).toUpperCase()}</span>
              )}
              <button type="button" aria-label="Save to wishlist" aria-pressed={wish.has(detail.ID)} onClick={() => toggleWish(detail.ID)} className="absolute right-4 top-4 transition hover:scale-110">
                <svg width="24" height="24" viewBox="0 0 24 24" fill={wish.has(detail.ID) ? "#111111" : "none"} stroke="#111111" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M19.8 5.1a5 5 0 0 0-7.1 0l-.7.7-.7-.7a5 5 0 1 0-7.1 7.1l7.8 7.8 7.8-7.8a5 5 0 0 0 0-7.1z" /></svg>
              </button>
            </div>
            <div className="relative">
              <button onClick={() => setDetail(null)} className="absolute right-0 top-0 text-[20px] leading-none text-ink-soft hover:text-ink" aria-label="Close">×</button>
              {tagOf(detail) && <p className="text-[12.5px] text-ink-faint">{tagOf(detail)}</p>}
              <h2 className="mt-1 pr-8 text-[20px] font-bold leading-snug text-ink">{detail.Name}</h2>
              {(detail.Size || detail.Color) && <p className="mt-0.5 text-[14.5px] text-ink-soft">{[detail.Size, detail.Color].filter(Boolean).join(" · ")}</p>}
              <Stars rating={detail.Rating} />
              {detail.OldPrice && detail.OldPrice > detail.Price ? (
                <>
                  <p className="mt-4 flex flex-wrap items-baseline gap-x-2.5">
                    <OldPrice value={detail.OldPrice} className="text-[15px]" />
                    <span className="tnum text-[18px] font-bold text-[#d01350]">{bdt(detail.Price)}</span>
                  </p>
                  <p className="mt-0.5 text-[13px] font-semibold text-[#d01350]">−{Math.round(((detail.OldPrice - detail.Price) / detail.OldPrice) * 100)}%</p>
                </>
              ) : (
                <p className="mt-4 flex flex-wrap items-baseline gap-x-2.5">
                  <span className="tnum text-[18px] font-bold text-ink">{bdt(detail.Price)}</span>
                </p>
              )}
              {sizeOptions(detail).length > 0 && (
                <div className="mt-6">
                  <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-ink-faint">Size</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {sizeOptions(detail).map((o) => (
                      <button key={o} type="button" onClick={() => onPick(detail)("size", o)} className={`min-w-[44px] border px-3 py-2 text-[13.5px] transition ${pickOf(detail).size === o ? "border-ink font-bold text-ink" : "border-line text-ink-soft hover:border-ink"}`}>{o}</button>
                    ))}
                  </div>
                </div>
              )}
              {colorOptions(detail).length > 0 && (
                <div className="mt-5">
                  <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-ink-faint">Colour</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {colorOptions(detail).map((o) => (
                      <button key={o} type="button" onClick={() => onPick(detail)("color", o)} className={`border px-3 py-2 text-[13.5px] transition ${pickOf(detail).color === o ? "border-ink font-bold text-ink" : "border-line text-ink-soft hover:border-ink"}`}>{o}</button>
                    ))}
                  </div>
                </div>
              )}
              <StockLine p={detail} />
              <div className="mt-6 space-y-2.5">
                <button disabled={detail.Stock <= 0} onClick={() => addToCart(detail)} className="w-full rounded-none bg-[#222324] px-5 py-3.5 text-[14.5px] font-semibold text-white transition hover:opacity-85 disabled:cursor-not-allowed disabled:opacity-40">
                  {detail.Stock <= 0 ? "Out of stock" : "Add to cart"}
                </button>
                <button disabled={detail.Stock <= 0} onClick={() => { setDraft({ product: detail, wholesale: false, qty: 1 }); setDetail(null); setTimeout(() => document.querySelector('[aria-label="Checkout"]')?.scrollIntoView({ behavior: "smooth", block: "start" }), 60); }} className="w-full rounded-none border border-ink px-5 py-3.5 text-[14.5px] font-semibold text-ink transition hover:bg-mist disabled:cursor-not-allowed disabled:opacity-40">
                  Order now — cash on delivery
                </button>
              </div>
              <dl className="mt-8 divide-y divide-line border-t border-line text-[13.5px]">
                <div className="flex gap-2.5 py-3"><dt className="w-28 flex-none font-semibold text-ink">Delivery</dt><dd className="text-ink-soft">Inside Dhaka {bdt(shop.deliveryInside)}{shop.deliveryEtaInside ? ` · ${shop.deliveryEtaInside}` : ""} — outside {bdt(shop.deliveryOutside)}{shop.deliveryEtaOutside ? ` · ${shop.deliveryEtaOutside}` : ""}</dd></div>
                {shop.freeDeliveryAbove > 0 && <div className="flex gap-2.5 py-3"><dt className="w-28 flex-none font-semibold text-ink">Free delivery</dt><dd className="text-ink-soft">On orders over {bdt(shop.freeDeliveryAbove)}</dd></div>}
                <div className="flex gap-2.5 py-3"><dt className="w-28 flex-none font-semibold text-ink">Payment</dt><dd className="text-ink-soft">Cash on delivery — pay when your order arrives</dd></div>
                {shop.returnPolicy && <div className="flex gap-2.5 py-3"><dt className="w-28 flex-none font-semibold text-ink">Returns</dt><dd className="text-ink-soft">{shop.returnPolicy}</dd></div>}
                {shop.description && <div className="flex gap-2.5 py-3"><dt className="w-28 flex-none font-semibold text-ink">About</dt><dd className="text-ink-soft">{shop.description}</dd></div>}
              </dl>
            </div>
          </div>
        </section>
      )}

      {!isBoutique && mode === "retail" && isFashion && (
        <section className="mt-12" aria-label="Products">
          <h2 className="text-[24px] font-normal text-ink">Our products</h2>
          <div className="mt-6 grid grid-cols-2 gap-x-4 gap-y-10 lg:grid-cols-4">
          {products.length === 0 && <p className="text-[15px] text-ink-soft">No products yet — the shop is still stocking its shelves.</p>}
          {visibleProducts.map((p) => {
            const cue = stockCue(p);
            return (
              <article key={p.ID} className="group">
                <div className="relative aspect-[3/4] w-full cursor-pointer bg-[#f6f6f6]" onClick={() => openDetail(p)} role="button" aria-label={`View ${p.Name}`}>
                  {p.Photo ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={p.Photo} alt={p.Name} className="absolute inset-0 h-full w-full object-contain p-5 transition duration-500 group-hover:scale-[1.03] sm:p-7" loading="lazy" />
                  ) : (
                    <span className="absolute inset-0 flex items-center justify-center text-[52px] font-black text-line">{p.Name.charAt(0).toUpperCase()}</span>
                  )}
                  <button type="button" aria-label="Save to wishlist" aria-pressed={wish.has(p.ID)} onClick={(e) => { e.stopPropagation(); toggleWish(p.ID); }} className="absolute right-3 top-3 transition hover:scale-110">
                    <svg width="22" height="22" viewBox="0 0 24 24" fill={wish.has(p.ID) ? "#111111" : "none"} stroke="#111111" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M19.8 5.1a5 5 0 0 0-7.1 0l-.7.7-.7-.7a5 5 0 1 0-7.1 7.1l7.8 7.8 7.8-7.8a5 5 0 0 0 0-7.1z" /></svg>
                  </button>
                </div>
                <div className="pt-3.5">
                  {tagOf(p) && <p className="text-[12px] text-ink-faint">{tagOf(p)}</p>}
                  <button type="button" onClick={() => openDetail(p)} className="mt-0.5 block w-full text-left">
                    <h3 className="line-clamp-1 text-[14.5px] font-bold leading-snug text-ink">{p.Name}</h3>
                  </button>
                  {(p.Size || p.Color) && <p className="line-clamp-1 text-[13.5px] text-ink-soft">{[p.Size, p.Color].filter(Boolean).join(" · ")}</p>}
                  {p.OldPrice && p.OldPrice > p.Price ? (
                    <>
                      <p className="mt-1.5 flex flex-wrap items-baseline gap-x-2">
                        <OldPrice value={p.OldPrice} className="text-[13px]" />
                        <span className="tnum text-[14.5px] font-bold text-[#d01350]">{bdt(p.Price)}</span>
                      </p>
                      <p className="text-[12px] font-semibold text-[#d01350]">−{Math.round(((p.OldPrice - p.Price) / p.OldPrice) * 100)}%</p>
                    </>
                  ) : (
                    <p className="mt-1.5 flex flex-wrap items-baseline gap-x-2">
                      <span className="tnum text-[14.5px] font-bold text-ink">{bdt(p.Price)}</span>
                    </p>
                  )}
                  {cue.out && <p className="mt-1 text-[12px] text-ink-faint">Out of stock</p>}
                </div>
              </article>
            );
          })}
          </div>
        </section>
      )}

      {/* GADGETS — the owner's reference card (2026-12-04): the whole
          photo up top on a clean ground, a clear price, and one
          quick cart button */}
      {!isBoutique && mode === "retail" && isGadgets && (
        <section className="mt-10" aria-label="Products">
          <SectionHead count={visibleProducts.length} />
          <div className="grid grid-cols-2 gap-4 sm:gap-5 lg:grid-cols-3">
          {products.length === 0 && <p className="text-[15px] text-ink-soft">No products yet — the shop is still stocking its shelves.</p>}
          {visibleProducts.map((p) => {
            const cue = stockCue(p);
            const saving = p.OldPrice && p.OldPrice > p.Price ? p.OldPrice - p.Price : 0;
            const pct = saving > 0 && p.OldPrice ? Math.round((saving / p.OldPrice) * 100) : 0;
            return (
              <article key={p.ID} className={`group overflow-hidden rounded-[22px] bg-panel shadow-[0_12px_40px_rgba(2,12,36,0.10)] ring-1 ring-line ${cardHex(p) ? "card-on-light" : ""}`} style={{ backgroundColor: cardHex(p) }}>
                <div className="relative aspect-square w-full bg-[#f6f4ef]">
                  {p.Photo ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={p.Photo} alt={p.Name} className="absolute inset-0 h-full w-full object-contain p-3" loading="lazy" />
                  ) : (
                    <span className="absolute inset-0 flex items-center justify-center text-[52px] font-black text-line">{p.Name.charAt(0).toUpperCase()}</span>
                  )}
                  <span className="absolute left-2.5 top-2.5 z-10 flex flex-col items-start gap-1.5">
                    <OfferTag tag={tagOf(p)} />
                    {pct > 0 && <span className="rounded-full bg-white/90 px-2 py-0.5 text-[11.5px] font-black text-ink shadow-sm">−{pct}%</span>}
                  </span>
                </div>
                <div className="px-4 py-4 sm:px-5">
                  <h2 className="text-[15.5px] font-bold leading-snug text-ink">{p.Name}</h2>
                  {(sizeOptions(p).length > 0 || colorOptions(p).length > 0)
                    ? <VariantPick p={p} pick={pickOf(p)} onPick={onPick(p)} accent={acc.base} />
                    : (p.Size || p.Color) && <p className="mt-0.5 text-[12.5px] text-ink-faint">{[p.Size, p.Color].filter(Boolean).join(" · ")}</p>}
                  <Stars rating={p.Rating} />
                  <StockLine p={p} />
                  <div className="mt-3 flex items-end justify-between gap-2">
                    <p className="min-w-0">
                      {saving > 0 && <OldPrice value={p.OldPrice || 0} className="block text-[12.5px]" />}
                      <span className="tnum block text-[19px] font-black leading-tight text-ink sm:text-[21px]">{bdt(p.Price)}</span>
                    </p>
                    <button type="button" aria-label={`Add ${p.Name} to cart`} disabled={cue.out} onClick={() => addToCart(p)} className="flex h-11 w-11 flex-none items-center justify-center rounded-[13px] bg-[var(--acc)] text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40">
                      <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><circle cx="9" cy="21" r="1" /><circle cx="20" cy="21" r="1" /><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" /></svg>
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
          </div>
        </section>
      )}

      {/* RETAIL catalogue — the layout follows the shop's trade */}
      {!isBoutique && mode === "retail" && !isFashion && !isGadgets && useList && (
        <section className="mt-8" aria-label="Products">
          <div className="max-w-[440px]">
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search products…" aria-label="Search products" className={inputCls} />
          </div>
          {shown.length === 0 && (
            <p className="mt-6 text-[15px] text-ink-soft">{products.length === 0 ? "No products yet — the shop is still stocking its shelves." : "Nothing matches that search."}</p>
          )}
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            {shown.map((p) => {
              const cue = stockCue(p);
              const saving = p.OldPrice && p.OldPrice > p.Price ? p.OldPrice - p.Price : 0;
              return (
                <article key={p.ID} className={`group relative flex gap-4 rounded-[18px] bg-panel p-3.5 shadow-[0_8px_30px_rgba(2,12,36,0.08)] ring-1 ring-line ${cardHex(p) ? "card-on-light" : ""}`} style={{ backgroundColor: cardHex(p) }}>
                  {saving > 0 && (
                    <span className="absolute -right-2 -top-2 z-10 flex h-12 w-12 rotate-[8deg] items-center justify-center rounded-full bg-[#d92b2b] text-center text-[9.5px] font-black leading-[1.05] text-white shadow-md">
                      Save<br />{bdt(saving)}
                    </span>
                  )}
                  <div className="relative h-[128px] w-[112px] shrink-0 overflow-hidden rounded-[12px] bg-[#f6f4ef] sm:h-[144px] sm:w-[128px]">
                    {tagOf(p) && <span className="absolute left-1.5 top-1.5 z-10"><OfferTag tag={tagOf(p)} /></span>}
                    {p.Photo ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={p.Photo} alt={p.Name} className="h-full w-full object-contain p-1.5" loading="lazy" />
                    ) : (
                      <span className="flex h-full w-full items-center justify-center text-[34px] font-black text-line">{p.Name.charAt(0).toUpperCase()}</span>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h2 className={`text-[15.5px] font-bold leading-snug text-ink ${saving > 0 ? "pr-9" : ""}`}>{p.Name}</h2>
                    <p className="mt-0.5 text-[12px] text-ink-faint">{[p.Size, p.Color].filter(Boolean).join(" · ")}</p>
                    <Stars rating={p.Rating} />
                    <p className="mt-1.5 flex flex-wrap items-baseline gap-x-2">
                      <span className="tnum text-[19px] font-black" style={{ color: acc.base }}>{bdt(p.Price)}</span>
                      {saving > 0 && <OldPrice value={p.OldPrice || 0} className="text-[13px]" />}
                    </p>
                    {saving > 0 && <span className="mt-1.5 inline-block rounded-full bg-[#d9f2c2] px-2.5 py-0.5 text-[12px] font-bold text-[#2f6b1f]">Save {bdt(saving)}</span>}
                    <StockLine p={p} />
                    <div className="mt-3 flex flex-wrap gap-2">
                      <button disabled={cue.out} onClick={() => addToCart(p)} className="rounded-full border-[1.5px] px-3.5 py-2 text-[13px] font-bold transition hover:opacity-80 disabled:cursor-not-allowed disabled:opacity-40" style={{ borderColor: acc.base, color: acc.base }}>
                        Add To Cart
                      </button>
                      <button disabled={cue.out} onClick={() => setDraft({ product: p, wholesale: false, qty: 1 })} className="rounded-full bg-[var(--acc)] px-4 py-2 text-[13px] font-bold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40">
                        {cue.out ? "Out of stock" : "Buy now"}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}
      {!isBoutique && mode === "retail" && !isFashion && !isGadgets && !useList && (
        <section className="mt-10" aria-label="Products">
          <SectionHead count={visibleProducts.length} />
          <div className={`grid sm:grid-cols-2 lg:grid-cols-3 ${shopType === "plants" ? "gap-6" : "gap-5"}`}>
          {products.length === 0 && <p className="text-[15px] text-ink-soft">No products yet — the shop is still stocking its shelves.</p>}
          {visibleProducts.map((p) => {
            const cue = stockCue(p);
            const saving = p.OldPrice && p.OldPrice > p.Price ? p.OldPrice - p.Price : 0;
            return (
              <article key={p.ID} className={`group transition duration-300 hover:-translate-y-[3px] ${cardShell(effCardStyle, shopType)} ${cardHex(p) ? "card-on-light" : ""} ${cardHex(p) && effCardStyle === "minimal" ? "rounded-[18px]" : ""}`} style={{ backgroundColor: cardHex(p) }}>
                <div className="relative">
                  <Photo p={p} shape={effPhotoShape} rounded={effCardStyle === "minimal" ? "rounded-[18px]" : ""} />
                  {tagOf(p) && <span className="absolute left-2.5 top-2.5 z-10"><OfferTag tag={tagOf(p)} /></span>}
                </div>
                <div className={`${cardBody(effCardStyle)} ${centered ? "text-center" : ""}`}>
                  <h2 className="text-[16px] font-bold leading-snug text-ink">{p.Name}</h2>
                  <p className={`mt-0.5 text-[12.5px] text-ink-faint ${shopType === "craft" ? "uppercase tracking-[0.06em]" : ""}`}>{[p.Size, p.Color].filter(Boolean).join(" · ")}</p>
                  <Stars rating={p.Rating} center={centered} />
                  <p className={`mt-2.5 flex flex-wrap items-baseline gap-x-2 ${centered ? "justify-center" : ""}`}>
                    <span className="tnum text-[22px] font-black text-ink">{bdt(p.Price)}</span>
                    {p.OldPrice && p.OldPrice > p.Price && <OldPrice value={p.OldPrice} className="text-[14px]" />}
                    {saving > 0 && <span className="rounded-full bg-[#d9f2c2] px-2 py-0.5 text-[11.5px] font-bold text-[#2f6b1f]">Save {bdt(saving)}</span>}
                  </p>
                  <StockLine p={p} center={centered} />
                  <div className="mt-4 flex gap-2">
                    <button disabled={cue.out} onClick={() => setDraft({ product: p, wholesale: false, qty: 1 })} className="flex-1 rounded-full bg-[var(--acc)] px-5 py-3 text-[14.5px] font-bold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40">
                      {cue.out ? "Out of stock" : "Order now"}
                    </button>
                    <button type="button" aria-label={`Add ${p.Name} to cart`} disabled={cue.out} onClick={() => addToCart(p)} className="flex w-[48px] flex-none items-center justify-center rounded-full border-[1.5px] transition hover:opacity-80 disabled:cursor-not-allowed disabled:opacity-40" style={{ borderColor: acc.base, color: acc.base }}>
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><circle cx="9" cy="21" r="1" /><circle cx="20" cy="21" r="1" /><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" /></svg>
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
          </div>
        </section>
      )}

      {/* WHOLESALE */}
      {mode === "wholesale" && (
        <section className="mt-8" aria-label="Wholesale">
          {!wsTerms ? (
            <div className="max-w-[480px] rounded-[14px] border border-line bg-panel px-5 py-5">
              <h2 className="text-[17px] font-extrabold text-navy-deep">Wholesale is invitation-only</h2>
              <p className="mt-1 text-[14px] leading-relaxed text-ink-soft">
                Resellers and shops: enter the wholesale code this shop gave you to see wholesale prices,
                minimum quantities and deal terms.
              </p>
              <div className="mt-4 flex gap-2">
                <input value={code} onChange={(e) => setCode(e.target.value)} onKeyDown={(e) => e.key === "Enter" && onUnlock()} className={inputCls} placeholder="Wholesale code" autoComplete="off" />
                <button onClick={onUnlock} disabled={unlocking || !code.trim()} className="shrink-0 rounded-full bg-[var(--acc)] px-5 py-2.5 text-[14.5px] font-bold text-white transition hover:opacity-90 disabled:opacity-50">
                  {unlocking ? "Checking…" : "Unlock"}
                </button>
              </div>
            </div>
          ) : (
            <>
              {(wsTerms.payment || wsTerms.deliveryTime || wsTerms.terms || wsTerms.advancePct > 0) && (
                <dl className="mb-6 flex flex-wrap gap-x-8 gap-y-2 rounded-[14px] border border-line bg-panel px-5 py-4 text-[13.5px]">
                  {wsTerms.payment && <div className="flex gap-2"><dt className="text-ink-faint">Payment</dt><dd className="font-semibold text-ink">{wsTerms.payment}</dd></div>}
                  {wsTerms.advancePct > 0 && <div className="flex gap-2"><dt className="text-ink-faint">Advance</dt><dd className="font-semibold text-ink">{wsTerms.advancePct}% in advance, rest on delivery</dd></div>}
                  {wsTerms.deliveryTime && <div className="flex gap-2"><dt className="text-ink-faint">Delivery time</dt><dd className="font-semibold text-ink">{wsTerms.deliveryTime}</dd></div>}
                  {wsTerms.terms && <div className="flex gap-2"><dt className="text-ink-faint">Condition</dt><dd className="font-semibold text-ink">{wsTerms.terms}</dd></div>}
                </dl>
              )}
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {wsProducts.length === 0 && <p className="text-[15px] text-ink-soft">No wholesale products are set yet.</p>}
                {wsProducts.map((p) => {
                  const cue = stockCue(p);
                  return (
                    <article key={p.ID} className={`group ${cardShell(cardStyle)} ${cardHex(p) ? "card-on-light" : ""} ${cardHex(p) && cardStyle === "minimal" ? "rounded-[18px]" : ""}`} style={{ backgroundColor: cardHex(p) }}>
                      <Photo p={p} shape={photoShape} rounded={cardStyle === "minimal" ? "rounded-[18px]" : ""} />
                      <div className={cardBody(cardStyle)}>
                        <h2 className="text-[16px] font-bold leading-snug text-ink">{p.Name}</h2>
                        <p className="mt-2.5 flex flex-wrap items-baseline gap-x-2">
                          <span className="tnum text-[22px] font-black text-ink">{bdt(p.WholesalePrice || 0)}</span>
                          <span className="text-[12.5px] font-semibold text-ink-faint">/ piece</span>
                          <span className="tnum text-[13.5px] font-medium text-ink-faint line-through">retail {bdt(p.Price)}</span>
                        </p>
                        <dl className="mt-2.5 space-y-1 text-[13px]">
                          <div className="flex gap-2"><dt className="text-ink-faint">Minimum order</dt><dd className="font-semibold text-ink">{p.MOQ || 1} pieces</dd></div>
                          {wsTerms.payment && <div className="flex gap-2"><dt className="text-ink-faint">Payment</dt><dd className="font-semibold text-ink">{wsTerms.payment}</dd></div>}
                          {wsTerms.advancePct > 0 && <div className="flex gap-2"><dt className="text-ink-faint">Advance</dt><dd className="font-semibold text-ink">{wsTerms.advancePct}%</dd></div>}
                          {wsTerms.deliveryTime && <div className="flex gap-2"><dt className="text-ink-faint">Delivery</dt><dd className="font-semibold text-ink">{wsTerms.deliveryTime}</dd></div>}
                          {(p.WholesaleNote || wsTerms.terms) && <div className="flex gap-2"><dt className="text-ink-faint">Condition</dt><dd className="font-semibold text-ink">{p.WholesaleNote || wsTerms.terms}</dd></div>}
                        </dl>
                        <StockLine p={p} />
                        <button disabled={cue.out} onClick={() => setDraft({ product: p, wholesale: true, qty: Math.max(1, p.MOQ || 1) })} className="mt-4 w-full rounded-full bg-[var(--acc)] px-5 py-3 text-[14.5px] font-bold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40">
                          {cue.out ? "Out of stock" : "Order wholesale"}
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            </>
          )}
        </section>
      )}

      {/* Cart bar — appears as soon as the basket has anything in it */}
      {mode === "retail" && cartCount > 0 && !cartOpen && (
        <div className="fixed inset-x-4 bottom-4 z-40 mx-auto flex max-w-[620px] items-center justify-between gap-3 rounded-full px-5 py-3 text-white shadow-[0_16px_40px_rgba(2,12,36,0.35)]" style={{ background: acc.base }}>
          <span className="text-[14px] font-bold">{cartCount} item{cartCount > 1 ? "s" : ""} · {bdt(cartSubtotal)}</span>
          <button onClick={() => { setCartOpen(true); setTimeout(() => cartRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 60); }} className="rounded-full bg-white/25 px-4 py-1.5 text-[13.5px] font-bold transition hover:bg-white/35">View cart</button>
        </div>
      )}
      {!isBoutique && mode === "retail" && shop.reviewsEnabled && (
        <section className="mt-14" aria-label="Customer reviews">
          <h2 className="text-[20px] font-bold text-ink">Customer reviews</h2>
          {reviews.length > 0 ? (
            <>
              <div
                className="no-scrollbar -mx-4 mt-5 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-1 lg:mx-0 lg:grid lg:grid-cols-3 lg:overflow-visible lg:px-0"
                onScroll={(e) => { const el = e.currentTarget; const w = el.scrollWidth - el.clientWidth; if (w > 0) setRevDot(Math.round((el.scrollLeft / w) * (reviews.length - 1))); }}
              >
                {reviews.map((r, i) => (
                  <article key={r.id || i} className="min-w-[86%] snap-start rounded-[20px] bg-panel p-6 shadow-[0_8px_30px_rgba(2,12,36,0.06)] ring-1 ring-line sm:min-w-[47%] lg:min-w-0">
                    <p className="line-clamp-5 text-[14.5px] leading-relaxed text-ink-soft">{r.text}</p>
                    <Stars rating={r.rating} />
                    <div className="mt-4 flex items-center gap-3">
                      {r.picture ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={r.picture} alt="" className="h-11 w-11 rounded-full object-cover" loading="lazy" />
                      ) : (
                        <span className="flex h-11 w-11 flex-none items-center justify-center rounded-full bg-mist text-[16px] font-black text-ink-soft">{r.name.charAt(0).toUpperCase()}</span>
                      )}
                      <span className="min-w-0">
                        <span className="block truncate text-[14.5px] font-bold text-ink">{r.name}</span>
                        <span className="block text-[12.5px] text-ink-faint">{r.role || (r.source === "facebook" ? "Facebook review" : "Website review")}</span>
                      </span>
                    </div>
                  </article>
                ))}
              </div>
              {reviews.length > 1 && (
                <div className="mt-3 flex justify-center gap-1.5 lg:hidden" aria-hidden>
                  {reviews.map((_, i) => (
                    <span key={i} className={`h-[7px] w-[7px] rounded-full ${i === revDot ? "bg-[var(--acc)]" : "bg-line"}`} />
                  ))}
                </div>
              )}
            </>
          ) : (
            <p className="mt-4 text-[14.5px] text-ink-soft">No reviews yet — be the first to share your experience.</p>
          )}
          <div className="mt-5 flex flex-wrap gap-2.5">
            {shop.pageUrl && shop.pageUrl.includes("facebook") && (
              <a href={`${shop.pageUrl.replace(/\/$/, "")}/reviews`} target="_blank" rel="noreferrer" className="rounded-full border-[1.5px] border-ink px-5 py-2.5 text-[13.5px] font-bold text-ink transition hover:bg-mist">
                Review us on Facebook
              </a>
            )}
            <button type="button" onClick={() => setRevFormOpen((o) => !o)} className="rounded-full bg-[var(--acc)] px-5 py-2.5 text-[13.5px] font-bold text-white transition hover:opacity-90">
              Write a review
            </button>
          </div>
          {revFormOpen && (
            <div className="mt-4 max-w-[560px] rounded-[20px] bg-panel p-5 ring-1 ring-line">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <input value={revDraft.name} onChange={(e) => setRevDraft({ ...revDraft, name: e.target.value })} placeholder="Your name" maxLength={60} className="w-full rounded-[12px] border border-line bg-transparent px-3.5 py-2.5 text-[14px] text-ink outline-none focus:border-[var(--acc)]" />
                  {revErrors.name && <p className="mt-1 text-[12.5px] font-semibold text-bad">{revErrors.name}</p>}
                </div>
                <input value={revDraft.role} onChange={(e) => setRevDraft({ ...revDraft, role: e.target.value })} placeholder="What you do (optional) — e.g. Teacher" maxLength={40} className="w-full rounded-[12px] border border-line bg-transparent px-3.5 py-2.5 text-[14px] text-ink outline-none focus:border-[var(--acc)]" />
              </div>
              <div className="mt-3.5 flex items-center gap-1" role="radiogroup" aria-label="Your rating">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button key={n} type="button" role="radio" aria-checked={revDraft.rating === n} onClick={() => setRevDraft({ ...revDraft, rating: n })} className="p-0.5" aria-label={`${n} stars`}>
                    <svg width="26" height="26" viewBox="0 0 24 24" fill={n <= revDraft.rating ? "#f5a623" : "none"} stroke="#f5a623" strokeWidth="1.7" strokeLinejoin="round" aria-hidden><path d="M12 2.6l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.5l-5.9 3.1 1.2-6.5L2.5 9.5l6.6-.9z" /></svg>
                  </button>
                ))}
                {revErrors.rating && <p className="ml-2 text-[12.5px] font-semibold text-bad">{revErrors.rating}</p>}
              </div>
              <textarea value={revDraft.text} onChange={(e) => setRevDraft({ ...revDraft, text: e.target.value })} placeholder="How was your experience with this shop?" maxLength={500} rows={3} className="mt-3 w-full rounded-[12px] border border-line bg-transparent px-3.5 py-2.5 text-[14px] text-ink outline-none focus:border-[var(--acc)]" />
              {revErrors.text && <p className="mt-1 text-[12.5px] font-semibold text-bad">{revErrors.text}</p>}
              <div className="mt-3.5 flex gap-2.5">
                <button type="button" disabled={revBusy} onClick={submitReview} className="rounded-full bg-[var(--acc)] px-5 py-2.5 text-[13.5px] font-bold text-white transition hover:opacity-90 disabled:opacity-50">
                  {revBusy ? "Posting…" : "Post review"}
                </button>
                <button type="button" onClick={() => setRevFormOpen(false)} className="rounded-full border border-line px-5 py-2.5 text-[13.5px] font-bold text-ink-soft">
                  Cancel
                </button>
              </div>
            </div>
          )}
        </section>
      )}
      </div>

      {!isBoutique && (
        <footer className="mx-auto mt-12 flex w-full max-w-[1100px] flex-wrap items-center justify-between gap-3 border-t border-line px-4 pb-8 pt-4 text-[12.5px] text-ink-faint sm:px-6">
          <span>{shop.name} · Cash on delivery</span>
          <a href="https://app.gomostha.com" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 font-semibold text-ink-soft transition hover:text-ink">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/gomostha-logo.svg" alt="" className="h-4 w-4 rounded-[4px]" />
            Powered by gomostha
          </a>
        </footer>
      )}
    </>
  );
}
