"use client";

/* ── The Boutique shop template (owner, 2026-12-06) ─────────────────
   The owner's Lovable "Universal Shop Template", rebuilt 1:1 from its
   own code (Fraunces + Inter, the oklch palette, the exact hero /
   product-card / offer-banner styling) on REAL shop data — products,
   prices, ratings, categories and offers all come from the Page.
   Everything the owner can change lives in the Website tab: template,
   font pair, primary + dark colors, hero and banner copy, the
   announcement line, and the section order (drag-and-drop). Sections
   render in exactly the owner's saved order. */

import { useMemo, useState } from "react";
import toast from "react-hot-toast";
import { ApiError } from "@/api-service/interceptor";
import { postShopReview, subscribeShop, type PProduct, type PShopInfo, type PShopReview } from "@/api-service/api-service";

const bdt = (n: number) => `৳${Math.round(n).toLocaleString("en-IN")}`;
const TONES = ["oklch(0.88 0.06 45)", "oklch(0.9 0.04 150)", "oklch(0.86 0.05 250)", "oklch(0.92 0.06 90)"];
const DISPLAY_FONTS: Record<string, string> = {
  fraunces: '"Fraunces", Georgia, serif',
  playfair: '"Playfair Display", Georgia, serif',
  modern: '"Inter", ui-sans-serif, system-ui, sans-serif',
};

const scrollTo = (id: string) => document.getElementById(`bq-${id}`)?.scrollIntoView({ behavior: "smooth", block: "start" });

function Stars({ n, color }: { n: number; color: string }) {
  return (
    <span className="flex items-center gap-0.5" aria-label={`${n} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <svg key={i} width="12" height="12" viewBox="0 0 24 24" fill={i <= Math.round(n) ? color : "none"} stroke={color} strokeWidth="1.8" aria-hidden><path d="M12 3.6l2.5 5.1 5.6.8-4 4 1 5.6-5.1-2.7-5.1 2.7 1-5.6-4-4 5.6-.8z" strokeLinejoin="round" /></svg>
      ))}
    </span>
  );
}

export default function BoutiqueShop({
  shop, products, reviews, cartCount, onAdd, onOrder, onOpenCart, onReviewsChange,
}: {
  shop: PShopInfo;
  products: PProduct[];
  reviews: PShopReview[];
  cartCount: number;
  onAdd: (p: PProduct) => void;
  onOrder: (p: PProduct) => void;
  onOpenCart: () => void;
  onReviewsChange: (r: PShopReview[]) => void;
}) {
  const primary = shop.primary || "#D75928";
  const dark = shop.dark || "#1E130E";
  const bg = "oklch(0.985 0.006 80)";
  const secondary = "oklch(0.95 0.015 75)";
  const muted = "oklch(0.5 0.02 55)";
  const line = "oklch(0.89 0.015 70)";
  const display = DISPLAY_FONTS[shop.fontPair || "fraunces"] || DISPLAY_FONTS.fraunces;
  const sans = '"Inter", ui-sans-serif, system-ui, sans-serif';

  const [query, setQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [activeCat, setActiveCat] = useState("All");
  const [email, setEmail] = useState("");
  const [subscribed, setSubscribed] = useState(false);
  const [subBusy, setSubBusy] = useState(false);
  const [revOpen, setRevOpen] = useState(false);
  const [revDraft, setRevDraft] = useState({ name: "", role: "", rating: 5, text: "" });
  const [revBusy, setRevBusy] = useState(false);

  const categories = useMemo<string[]>(() => {
    const fromConfig = (shop.categories || []).filter((x): x is string => Boolean(x));
    if (fromConfig.length) return fromConfig;
    return [...new Set(products.map((p) => p.Category).filter((x): x is string => Boolean(x)))];
  }, [shop.categories, products]);

  const shown = useMemo(() => {
    let list = activeCat === "All" ? products : products.filter((p) => p.Category === activeCat);
    const q = query.trim().toLowerCase();
    if (q) list = list.filter((p) => p.Name.toLowerCase().includes(q));
    return list;
  }, [products, activeCat, query]);

  const heroPhotos = useMemo(() => {
    const own = (shop.heroImages || []).filter(Boolean);
    if (own.length >= 3) return own.slice(0, 3);
    const fromProducts = products.map((p) => p.Photo).filter(Boolean);
    return [...own, ...fromProducts].slice(0, 3);
  }, [shop.heroImages, products]);

  const pickCategory = (c: string) => { setActiveCat(c); scrollTo("products"); };

  const subscribe = async () => {
    if (subBusy) return;
    setSubBusy(true);
    try {
      await subscribeShop(shop.slug, email.trim());
      setSubscribed(true);
      toast.success("Subscribed — welcome!");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not subscribe. Please try again.");
    } finally { setSubBusy(false); }
  };

  const postReview = async () => {
    if (revBusy) return;
    setRevBusy(true);
    try {
      await postShopReview(shop.slug, revDraft);
      onReviewsChange([{ id: `local-${Date.now()}`, ...revDraft, createdAt: new Date().toISOString(), source: "website" as const, picture: "" }, ...reviews].slice(0, shop.reviewsCount || 6));
      setRevDraft({ name: "", role: "", rating: 5, text: "" });
      setRevOpen(false);
      toast.success("Thank you! Your review is live.");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not post your review. Please try again.");
    } finally { setRevBusy(false); }
  };

  const sectionEls: Record<string, React.ReactNode> = {
    announcement: (
      <div key="announcement" className="px-4 py-2.5 text-center text-[13px] font-medium" style={{ background: dark, color: bg }}>
        {shop.announcement || (shop.freeDeliveryAbove > 0 ? `Free delivery on orders over ${bdt(shop.freeDeliveryAbove)}` : shop.tagline || `Welcome to ${shop.name}`)}
      </div>
    ),
    hero: (
      <section key="hero" id="bq-hero" className="mx-auto grid w-full max-w-7xl items-center gap-10 px-4 py-12 sm:px-6 md:grid-cols-2 md:py-20">
        <div className="min-w-0">
          <p className="text-sm font-medium uppercase tracking-[0.2em]" style={{ color: primary }}>{shop.heroEyebrow || shop.tagline || "New season collection"}</p>
          <h1 className="mt-4 text-5xl font-bold leading-[1.05] tracking-tight md:text-7xl" style={{ fontFamily: display, color: dark }}>{shop.heroTitle || shop.name}</h1>
          {(shop.heroText || shop.description) && <p className="mt-6 max-w-md text-lg" style={{ color: muted }}>{shop.heroText || shop.description}</p>}
          <div className="mt-8 flex flex-wrap gap-3">
            <button type="button" onClick={() => scrollTo("products")} className="inline-flex items-center gap-2 rounded-full px-7 py-3.5 font-medium text-white transition hover:opacity-90" style={{ background: primary }}>
              Shop now
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M5 12h14M13 6l6 6-6 6" /></svg>
            </button>
            {categories.length > 0 && (
              <button type="button" onClick={() => scrollTo("categories")} className="inline-flex items-center rounded-full border px-7 py-3.5 font-medium transition hover:opacity-80" style={{ borderColor: `${dark}33`, color: dark }}>View categories</button>
            )}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4">
          {[0, 1, 2].map((i) => (
            <div key={i} className={`relative overflow-hidden rounded-3xl ${i === 0 ? "row-span-2 aspect-[3/5]" : "aspect-square"}`} style={{ background: TONES[i % TONES.length] }}>
              {heroPhotos[i] ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={heroPhotos[i]} alt="" className="absolute inset-0 h-full w-full object-cover" loading={i === 0 ? "eager" : "lazy"} />
              ) : (
                <svg className="absolute left-1/2 top-1/2 h-10 w-10 -translate-x-1/2 -translate-y-1/2" style={{ color: `${dark}66` }} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden><path d="M21 8l-9-5-9 5v8l9 5 9-5V8z" /><path d="M3 8l9 5 9-5M12 13v8" /></svg>
              )}
            </div>
          ))}
        </div>
      </section>
    ),
    perks: (
      <section key="perks" id="bq-perks" className="border-y" style={{ background: secondary, borderColor: line }}>
        <div className="mx-auto grid w-full max-w-7xl gap-6 px-4 py-8 sm:grid-cols-3 sm:px-6">
          {[
            { t: "Fast delivery", s: shop.deliveryEtaInside || shop.deliveryEtaOutside ? `Inside ${shop.deliveryEtaInside || "—"} · Outside ${shop.deliveryEtaOutside || "—"}` : "Home delivery, cash on delivery", icon: <path d="M3 7h11v8H3zM14 10h4l3 3v2h-7z" /> },
            { t: "Cash on delivery", s: "Pay when your order arrives", icon: <path d="M4 8a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z" /> },
            { t: "Trusted shop", s: "A verified Facebook Page seller", icon: <path d="M12 3l7 3v5c0 5-3.5 8-7 10-3.5-2-7-5-7-10V6z" /> },
          ].map((perk) => (
            <div key={perk.t} className="flex items-start gap-3">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={primary} strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="mt-0.5 flex-none" aria-hidden>{perk.icon}<circle cx="7" cy="18" r="1.6" /><circle cx="17" cy="18" r="1.6" /></svg>
              <div className="min-w-0">
                <p className="font-semibold" style={{ color: dark }}>{perk.t}</p>
                <p className="mt-0.5 text-sm" style={{ color: muted }}>{perk.s}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
    ),
    categories: categories.length ? (
      <section key="categories" id="bq-categories" className="mx-auto w-full max-w-7xl px-4 pt-20 sm:px-6">
        <h2 className="text-3xl font-bold md:text-4xl" style={{ fontFamily: display, color: dark }}>Shop by category</h2>
        <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-4">
          {categories.map((c, i) => {
            const photo = products.find((p) => p.Category === c && p.Photo)?.Photo;
            return (
              <button key={c} type="button" onClick={() => pickCategory(c)} className="group text-left">
                <span className="relative block aspect-[4/5] overflow-hidden rounded-3xl" style={{ background: TONES[i % TONES.length] }}>
                  {photo ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={photo} alt="" className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" loading="lazy" />
                  ) : (
                    <svg className="absolute left-1/2 top-1/2 h-10 w-10 -translate-x-1/2 -translate-y-1/2" style={{ color: `${dark}66` }} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden><path d="M21 8l-9-5-9 5v8l9 5 9-5V8z" /><path d="M3 8l9 5 9-5M12 13v8" /></svg>
                  )}
                </span>
                <span className="mt-3 block text-xs font-medium uppercase tracking-wider" style={{ color: muted }}>{c}</span>
              </button>
            );
          })}
        </div>
      </section>
    ) : null,
    products: (
      <section key="products" id="bq-products" className="mx-auto w-full max-w-7xl px-4 pt-20 sm:px-6">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h2 className="text-3xl font-bold md:text-4xl" style={{ fontFamily: display, color: dark }}>{activeCat === "All" && !query ? "Best sellers" : "Our products"}</h2>
          <span className="text-sm font-medium" style={{ color: primary }}>{shown.length} product{shown.length === 1 ? "" : "s"}</span>
        </div>
        {categories.length > 0 && (
          <div className="no-scrollbar mt-6 flex max-w-full gap-2 overflow-x-auto pb-1">
            {["All", ...categories].map((c) => (
              <button key={c} type="button" onClick={() => setActiveCat(c)} className="flex-none rounded-full border px-4 py-2 text-[13px] font-medium transition" style={activeCat === c ? { background: dark, color: bg, borderColor: dark } : { borderColor: line, color: dark }}>{c}</button>
            ))}
          </div>
        )}
        {shown.length === 0 ? (
          <p className="mt-10 text-[15px]" style={{ color: muted }}>No products match{query ? ` “${query}”` : ""} right now.</p>
        ) : (
          <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-4">
            {shown.map((p, i) => {
              const badge = p.OfferTag || shop.offerTag || "";
              const out = p.Stock <= 0;
              return (
                <div key={p.ID} className="group min-w-0">
                  <div className="relative overflow-hidden rounded-2xl" style={{ background: TONES[i % TONES.length] }}>
                    <button type="button" onClick={() => onOrder(p)} className="block w-full" aria-label={`Order ${p.Name}`}>
                      {p.Photo ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={p.Photo} alt={p.Name} className="aspect-[4/5] w-full object-cover transition-transform duration-500 group-hover:scale-105" loading="lazy" />
                      ) : (
                        <span className="relative block aspect-[4/5]">
                          <svg className="absolute left-1/2 top-1/2 h-10 w-10 -translate-x-1/2 -translate-y-1/2" style={{ color: `${dark}66` }} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden><path d="M21 8l-9-5-9 5v8l9 5 9-5V8z" /><path d="M3 8l9 5 9-5M12 13v8" /></svg>
                        </span>
                      )}
                    </button>
                    {badge && <span className="absolute left-3 top-3 rounded-full px-3 py-1 text-xs font-medium" style={{ background: dark, color: bg }}>{badge}</span>}
                    {out ? (
                      <span className="absolute bottom-3 left-3 rounded-full bg-white/95 px-3 py-1 text-xs font-semibold" style={{ color: dark }}>Sold out</span>
                    ) : (
                      <button type="button" aria-label={`Add ${p.Name} to cart`} onClick={() => onAdd(p)} className="absolute bottom-3 right-3 flex h-10 w-10 items-center justify-center rounded-full text-white shadow-lg transition-transform hover:scale-110" style={{ background: primary }}>
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden><path d="M12 5v14M5 12h14" /></svg>
                      </button>
                    )}
                  </div>
                  <div className="mt-3 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      {p.Category && <p className="text-xs uppercase tracking-wider" style={{ color: muted }}>{p.Category}</p>}
                      <button type="button" onClick={() => onOrder(p)} className="block max-w-full truncate text-left font-medium hover:opacity-70" style={{ color: dark }}>{p.Name}</button>
                      {typeof p.Rating === "number" && p.Rating > 0 && (
                        <p className="mt-1 flex items-center gap-1 text-xs" style={{ color: muted }}>
                          <svg width="12" height="12" viewBox="0 0 24 24" fill={primary} aria-hidden><path d="M12 3.6l2.5 5.1 5.6.8-4 4 1 5.6-5.1-2.7-5.1 2.7 1-5.6-4-4 5.6-.8z" /></svg>
                          {p.Rating.toFixed(1)}
                        </p>
                      )}
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="font-semibold" style={{ color: dark }}>{bdt(p.Price)}</p>
                      {typeof p.OldPrice === "number" && p.OldPrice > p.Price && <p className="text-xs line-through" style={{ color: muted }}>{bdt(p.OldPrice)}</p>}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    ),
    offer: (shop.bannerTitle || (shop.offers || []).length) ? (
      <section key="offer" id="bq-offer" className="mx-auto w-full max-w-7xl px-4 pt-20 sm:px-6">
        <div className="relative overflow-hidden rounded-3xl px-8 py-16 md:px-16" style={{ background: dark, color: bg }}>
          <div className="absolute -right-20 -top-20 h-72 w-72 rounded-full" style={{ background: `${primary}66` }} aria-hidden />
          <div className="relative max-w-lg">
            <p className="text-sm uppercase tracking-[0.2em]" style={{ color: primary }}>{shop.bannerEyebrow || "Limited offer"}</p>
            <h2 className="mt-3 text-4xl font-bold md:text-5xl" style={{ fontFamily: display }}>{shop.bannerTitle || (shop.offers || [])[0]}</h2>
            {(shop.bannerText || (shop.offers || []).length > 1) && <p className="mt-4" style={{ color: `${bg}b3` }}>{shop.bannerText || (shop.offers || []).slice(1).join(" · ")}</p>}
            <button type="button" onClick={() => scrollTo("products")} className="mt-8 inline-flex rounded-full px-7 py-3.5 font-medium text-white transition hover:opacity-90" style={{ background: primary }}>Shop the sale</button>
          </div>
        </div>
      </section>
    ) : null,
    reviews: shop.reviewsEnabled ? (
      <section key="reviews" id="bq-reviews" className="mx-auto w-full max-w-7xl px-4 pt-20 sm:px-6">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h2 className="text-3xl font-bold md:text-4xl" style={{ fontFamily: display, color: dark }}>What customers say</h2>
          <button type="button" onClick={() => setRevOpen((v) => !v)} className="text-sm font-medium hover:underline" style={{ color: primary }}>Write a review</button>
        </div>
        {revOpen && (
          <div className="mt-6 max-w-xl rounded-2xl border bg-white p-5" style={{ borderColor: line }}>
            <div className="grid gap-3">
              <input value={revDraft.name} onChange={(e) => setRevDraft({ ...revDraft, name: e.target.value })} placeholder="Your name" className="rounded-full border px-5 py-3 text-[14.5px] outline-none" style={{ borderColor: line, color: dark }} />
              <div className="flex items-center gap-1.5">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button key={n} type="button" aria-label={`${n} stars`} onClick={() => setRevDraft({ ...revDraft, rating: n })}>
                    <svg width="22" height="22" viewBox="0 0 24 24" fill={n <= revDraft.rating ? primary : "none"} stroke={primary} strokeWidth="1.6" aria-hidden><path d="M12 3.6l2.5 5.1 5.6.8-4 4 1 5.6-5.1-2.7-5.1 2.7 1-5.6-4-4 5.6-.8z" strokeLinejoin="round" /></svg>
                  </button>
                ))}
              </div>
              <textarea value={revDraft.text} onChange={(e) => setRevDraft({ ...revDraft, text: e.target.value })} placeholder="How was the product?" rows={3} className="rounded-2xl border px-5 py-3 text-[14.5px] outline-none" style={{ borderColor: line, color: dark }} />
              <button type="button" onClick={postReview} disabled={revBusy || !revDraft.name.trim() || !revDraft.text.trim()} className="rounded-full px-6 py-3 font-medium text-white transition hover:opacity-90 disabled:opacity-50" style={{ background: primary }}>{revBusy ? "Posting…" : "Post review"}</button>
            </div>
          </div>
        )}
        {reviews.length === 0 ? (
          <p className="mt-6 text-[15px]" style={{ color: muted }}>No reviews yet — be the first to share yours.</p>
        ) : (
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {reviews.map((r) => (
              <article key={r.id} className="rounded-2xl border bg-white p-5" style={{ borderColor: line }}>
                <Stars n={r.rating} color={primary} />
                <p className="mt-3 text-[14.5px] leading-relaxed" style={{ color: dark }}>{r.text}</p>
                <p className="mt-3 text-[13px] font-semibold" style={{ color: dark }}>{r.name}{r.source === "facebook" && <span className="ml-2 font-normal" style={{ color: muted }}>via Facebook</span>}</p>
              </article>
            ))}
          </div>
        )}
      </section>
    ) : null,
    newsletter: (
      <section key="newsletter" className="mx-auto w-full max-w-3xl px-4 pb-4 pt-20 text-center sm:px-6">
        <h2 className="text-3xl font-bold" style={{ fontFamily: display, color: dark }}>Join our newsletter</h2>
        <p className="mt-3" style={{ color: muted }}>Get updates on new arrivals and exclusive offers.</p>
        {subscribed ? (
          <p className="mx-auto mt-6 max-w-md rounded-full px-5 py-3 font-medium" style={{ background: secondary, color: dark }}>You are subscribed — thank you!</p>
        ) : (
          <form className="mx-auto mt-6 flex max-w-md gap-2" onSubmit={(e) => { e.preventDefault(); subscribe(); }}>
            <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Your email" className="min-w-0 flex-1 rounded-full border px-5 py-3 outline-none" style={{ borderColor: line, background: bg, color: dark }} />
            <button type="submit" disabled={subBusy} className="shrink-0 rounded-full px-6 py-3 font-medium text-white transition hover:opacity-90 disabled:opacity-50" style={{ background: primary }}>{subBusy ? "…" : "Subscribe"}</button>
          </form>
        )}
      </section>
    ),
  };

  const order = (shop.sections && shop.sections.length ? shop.sections : ["announcement", "hero", "perks", "categories", "products", "offer", "reviews", "newsletter"]).filter((id) => id !== "announcement");

  return (
    <div style={{ background: bg, color: dark, fontFamily: sans }} className="min-h-screen">
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      <link href="https://fonts.googleapis.com/css2?family=Fraunces:wght@600;700&family=Inter:wght@400;500;600;700&family=Playfair+Display:wght@600;700&display=swap" rel="stylesheet" />

      {shop.sections?.includes("announcement") && sectionEls.announcement}

      {/* Header — the template's own: links, serif logo, icons */}
      <header className="border-b" style={{ borderColor: line, background: bg }}>
        <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-3 px-4 py-4 sm:px-6">
          <nav className="hidden flex-1 items-center gap-6 text-[14.5px] font-medium md:flex" style={{ color: dark }}>
            <button type="button" onClick={() => scrollTo("products")} className="hover:opacity-70">Shop</button>
            {categories.length > 0 && <button type="button" onClick={() => scrollTo("categories")} className="hover:opacity-70">Categories</button>}
            {(shop.bannerTitle || (shop.offers || []).length > 0) && <button type="button" onClick={() => scrollTo("offer")} className="hover:opacity-70">Sale</button>}
          </nav>
          <div className="flex flex-1 items-center gap-2.5 md:justify-center">
            {shop.picture && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={shop.picture} alt="" className="h-9 w-9 flex-none rounded-full object-cover" />
            )}
            <span className="truncate text-[26px] font-bold leading-none" style={{ fontFamily: display, color: dark }}>{shop.name}<span style={{ color: primary }}>.</span></span>
          </div>
          <div className="flex flex-1 items-center justify-end gap-2">
            <button type="button" aria-label="Search products" onClick={() => setSearchOpen((v) => !v)} className="flex h-10 w-10 items-center justify-center rounded-full border transition hover:opacity-70" style={{ borderColor: line, color: dark }}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>
            </button>
            <button type="button" aria-label="Open cart" onClick={onOpenCart} className="relative flex h-10 w-10 items-center justify-center rounded-full border transition hover:opacity-70" style={{ borderColor: line, color: dark }}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M6 7h15l-1.5 9h-12z" /><path d="M6 7L5 3H2" /><circle cx="9" cy="20" r="1.4" /><circle cx="17" cy="20" r="1.4" /></svg>
              {cartCount > 0 && <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-[11px] font-bold text-white" style={{ background: primary }}>{cartCount}</span>}
            </button>
          </div>
        </div>
        {searchOpen && (
          <div className="mx-auto w-full max-w-7xl px-4 pb-4 sm:px-6">
            <input autoFocus value={query} onChange={(e) => { setQuery(e.target.value); }} onKeyUp={() => scrollTo("products")} placeholder="Search products…" className="w-full rounded-full border px-5 py-3 text-[14.5px] outline-none" style={{ borderColor: line, background: bg, color: dark }} />
          </div>
        )}
      </header>

      <main>
        {order.map((id) => sectionEls[id] || null)}
      </main>

      {/* Footer — the template's dark footer */}
      <footer className="mt-20" style={{ background: dark, color: bg }}>
        <div className="mx-auto grid w-full max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-4">
          <div>
            <p className="text-[24px] font-bold" style={{ fontFamily: display }}>{shop.name}<span style={{ color: primary }}>.</span></p>
            <p className="mt-3 max-w-[30ch] text-sm leading-relaxed" style={{ color: `${bg}99` }}>{shop.tagline || shop.description || "Quality products, cash on delivery."}</p>
            {shop.businessPhone && <p className="mt-3 text-sm" style={{ color: `${bg}99` }}>{shop.businessPhone}</p>}
          </div>
          <nav>
            <p className="font-medium">Shop</p>
            <ul className="mt-3 space-y-2 text-sm" style={{ color: `${bg}99` }}>
              <li><button type="button" onClick={() => pickCategory("All")} className="hover:opacity-70">All products</button></li>
              {categories.slice(0, 4).map((c) => <li key={c}><button type="button" onClick={() => pickCategory(c)} className="hover:opacity-70">{c}</button></li>)}
            </ul>
          </nav>
          <nav>
            <p className="font-medium">Help</p>
            <ul className="mt-3 space-y-2 text-sm" style={{ color: `${bg}99` }}>
              <li><button type="button" onClick={() => scrollTo("perks")} className="hover:opacity-70">Delivery</button></li>
              {shop.returnPolicy && <li><span>{`Returns: ${shop.returnPolicy.slice(0, 60)}${shop.returnPolicy.length > 60 ? "…" : ""}`}</span></li>}
              <li><button type="button" onClick={() => scrollTo("reviews")} className="hover:opacity-70">Reviews</button></li>
            </ul>
          </nav>
          <nav>
            <p className="font-medium">Company</p>
            <ul className="mt-3 space-y-2 text-sm" style={{ color: `${bg}99` }}>
              <li><button type="button" onClick={() => scrollTo("hero")} className="hover:opacity-70">About</button></li>
              {shop.pageUrl && <li><a href={shop.pageUrl} target="_blank" rel="noreferrer" className="hover:opacity-70">Facebook Page</a></li>}
              {shop.businessAddress && <li><span>{shop.businessAddress}</span></li>}
            </ul>
          </nav>
        </div>
        <div className="border-t" style={{ borderColor: `${bg}1f` }}>
          <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-4 text-center text-[12.5px] sm:px-6" style={{ color: `${bg}80` }}>
            <span>© {new Date().getFullYear()} {shop.name}. All rights reserved.</span>
            <a href="https://app.gomostha.com" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 font-semibold transition hover:opacity-80">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/gomosto-mark.svg" alt="" className="h-4 w-4 rounded-[4px]" />
              Powered by gomostha
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
