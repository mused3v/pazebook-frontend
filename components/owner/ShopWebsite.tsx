"use client";

/**
 * Shop website settings — the public shop's type, look and delivery
 * information, with a live preview. Lives in the Website main tab
 * (owner rule, 2026-12-03: a main tab, after being buried inside
 * Settings). One form per owner; a Page picker appears when the
 * owner has more than one Page.
 */
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { deletePageReview, patchPageConfig, submitEnquiry, type PPage, type PProduct, type PWebsiteReview } from "@/api-service/api-service";
import { ApiError } from "@/api-service/interceptor";
import { CARD_BG_HEX, CARD_BG_OPTIONS } from "@/components/shop/card-bg";
import { compressImage } from "./compress-image";

export const SHOP_TYPES: { id: string; name: string; blurb: string }[] = [
  { id: "general", name: "General", blurb: "The all-purpose shop — suits anything you sell." },
  { id: "fashion", name: "Clothes & fashion", blurb: "Tall photos, clean centred cards — made for wearables." },
  { id: "grocery", name: "Grocery & food", blurb: "List cards, discount badges and search — like a modern bazaar." },
  { id: "beauty", name: "Cosmetics & beauty", blurb: "Soft, airy, centred cards with extra-round photos." },
  { id: "plants", name: "Plants & trees", blurb: "Calm and roomy, square photos, gentle spacing." },
  { id: "craft", name: "Handmade & craft", blurb: "Editorial bordered cards — a maker's catalogue feel." },
  { id: "gadgets", name: "Gadgets & electronics", blurb: "Phones and gear — whole photo on a clean card, clear price, quick cart button." },
];

const PREVIEW_ACCENTS: Record<string, { base: string; deep: string }> = {
  navy: { base: "#0b5cad", deep: "#16305e" },
  emerald: { base: "#0e7a4f", deep: "#093f29" },
  rose: { base: "#be3455", deep: "#6d1a30" },
  amber: { base: "#b45309", deep: "#6e3203" },
  violet: { base: "#6d4fc2", deep: "#3a2769" },
};

const ACCENT_SWATCHES = [
  ["navy", "#0b5cad", "Navy"],
  ["emerald", "#0e7a4f", "Emerald"],
  ["rose", "#be3455", "Rose"],
  ["amber", "#b45309", "Amber"],
  ["violet", "#6d4fc2", "Violet"],
] as const;

function Seg<T extends string>({ value, options, onChange }: { value: T; options: { v: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <div className="no-scrollbar flex min-w-0 max-w-full gap-1 overflow-x-auto rounded-full bg-mist p-1">
      {options.map((o) => (
        <button key={o.v} type="button" onClick={() => onChange(o.v)} className={`flex-none whitespace-nowrap rounded-full px-3 py-1.5 text-[13px] font-semibold transition-colors ${value === o.v ? "bg-panel text-ink" : "text-ink-soft hover:text-ink"}`}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

/* A living miniature of the public shop, drawn from the settings as
   the owner changes them — the modern-website-builder feel. */
export function ShopPreview({ name, tagline, accent, heroStyle, cardStyle, photoShape, type, products, heroImages, offers, cardBg }: {
  name: string; tagline: string; accent: string; heroStyle: string; cardStyle: string; photoShape: string; type: string;
  products: PProduct[]; heroImages?: string[]; offers?: string[]; cardBg?: string;
}) {
  const acc = PREVIEW_ACCENTS[accent] || PREVIEW_ACCENTS.navy;
  const items: PProduct[] = products.length >= 2 ? products.slice(0, 2) : [
    { ID: "demo1", Name: "Your product", Price: 1200, Size: "", Color: "", Stock: 5 },
    { ID: "demo2", Name: "Second product", Price: 850, OldPrice: 1000, Size: "", Color: "", Stock: 3 },
  ];
  const shape = type === "fashion" || type === "beauty" ? "portrait" : type === "craft" || type === "plants" ? "square" : photoShape;
  const shell = cardStyle === "sharp" || type === "craft"
    ? "overflow-hidden rounded-[6px] border border-line bg-panel"
    : cardStyle === "minimal"
      ? ""
      : `overflow-hidden bg-panel ring-1 ring-line ${type === "beauty" ? "rounded-[20px]" : "rounded-[16px]"}`;
  const bdt = (n: number) => `৳${Math.round(n).toLocaleString("en-IN")}`;
  return (
    <div className="overflow-hidden rounded-[18px] border border-line bg-background">
      {heroImages && heroImages.length > 0 ? (
        <div className="relative">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={heroImages[0]} alt="" className="h-[104px] w-full object-cover" />
          <div className="absolute inset-0" style={{ background: "linear-gradient(180deg, transparent 30%, rgba(5,12,24,0.72) 100%)" }} />
          <div className="absolute inset-x-4 bottom-3">
            <p className="truncate text-[17px] font-black tracking-[-0.02em] text-white">{name}</p>
            {tagline && <p className="truncate text-[11px] text-white/85">{tagline}</p>}
          </div>
          {heroImages.length > 1 && (
            <div className="absolute bottom-2 right-3 flex gap-1">
              {heroImages.map((_, i) => (
                <span key={i} className={`h-1 rounded-full ${i === 0 ? "w-3.5 bg-white" : "w-1 bg-white/50"}`} />
              ))}
            </div>
          )}
        </div>
      ) : heroStyle === "clean" ? (
        <div className="px-4 py-4" style={{ background: `color-mix(in srgb, ${acc.base} 9%, transparent)` }}>
          <p className="text-[8.5px] font-semibold uppercase tracking-[0.14em]" style={{ color: acc.base }}>Shop</p>
          <p className="mt-0.5 truncate text-[17px] font-black tracking-[-0.02em] text-navy-deep">{name}</p>
          {tagline && <p className="truncate text-[11px] text-ink-soft">{tagline}</p>}
        </div>
      ) : (
        <div className="px-4 pb-4 pt-8" style={{ background: `linear-gradient(125deg, ${acc.deep} 0%, ${acc.base} 92%)` }}>
          <p className="text-[8.5px] font-semibold uppercase tracking-[0.14em] text-white/70">Shop</p>
          <p className="mt-0.5 truncate text-[17px] font-black tracking-[-0.02em] text-white">{name}</p>
          {tagline && <p className="truncate text-[11px] text-white/85">{tagline}</p>}
        </div>
      )}
      {offers && offers.length > 0 && (
        <div className="mx-3 mt-3 flex items-center gap-2 rounded-[10px] px-2.5 py-2" style={{ background: `color-mix(in srgb, ${acc.base} 12%, transparent)` }}>
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke={acc.base} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M12.6 2.9 21 11.3a2 2 0 0 1 0 2.8l-6.9 6.9a2 2 0 0 1-2.8 0L2.9 12.6A2 2 0 0 1 2.3 11.2V4.5a2 2 0 0 1 2-2h6.7a2 2 0 0 1 1.6.4z" /><circle cx="7.5" cy="7.5" r="1" fill={acc.base} /></svg>
          <p className="min-w-0 truncate text-[10.5px] font-bold" style={{ color: acc.base }}>{offers[0]}</p>
          {offers.length > 1 && <span className="ml-auto shrink-0 text-[9px] font-bold" style={{ color: acc.base }}>+{offers.length - 1} more</span>}
        </div>
      )}
      <div className="flex gap-1.5 px-3 pt-3">
        <span className="rounded-full bg-mist px-2 py-1 text-[9px] font-semibold text-ink-soft">Inside Dhaka ৳60</span>
        <span className="rounded-full bg-mist px-2 py-1 text-[9px] font-semibold text-ink-soft">Cash on delivery</span>
      </div>
      {type === "grocery" || cardStyle === "bazaar" ? (
        <div className="space-y-2.5 px-3 py-3">
          {items.map((p) => (
            <div key={p.ID} className="relative flex gap-2.5 rounded-[12px] bg-panel p-2.5 ring-1 ring-line" style={{ backgroundColor: CARD_BG_HEX[p.CardBg || cardBg || ""] || undefined }}>
              {p.OldPrice && p.OldPrice > p.Price && (
                <span className="absolute -right-1.5 -top-1.5 flex h-8 w-8 rotate-[8deg] items-center justify-center rounded-full bg-[#d92b2b] text-center text-[6.5px] font-black leading-[1.05] text-white">Save<br />{bdt(p.OldPrice - p.Price)}</span>
              )}
              <div className="flex h-[52px] w-[52px] shrink-0 items-center justify-center overflow-hidden rounded-[8px] bg-mist">
                {p.Photo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={p.Photo} alt="" className="h-full w-full object-cover" />
                ) : (
                  <span className="text-[18px] font-black text-line">{p.Name.charAt(0).toUpperCase()}</span>
                )}
              </div>
              <div className="min-w-0">
                <p className="truncate text-[11.5px] font-bold text-ink">{p.Name}</p>
                <p className="tnum text-[12.5px] font-black" style={{ color: acc.base }}>{bdt(p.Price)}</p>
                <span className="mt-1 inline-block rounded-full px-2.5 py-0.5 text-[9px] font-bold text-white" style={{ background: acc.base }}>Order now</span>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-2.5 px-3 py-3">
          {items.map((p) => (
            <div key={p.ID} className={shell} style={{ backgroundColor: CARD_BG_HEX[p.CardBg || cardBg || ""] || undefined }}>
              <div className={`${shape === "square" ? "aspect-square" : "aspect-[4/5]"} flex w-full items-center justify-center overflow-hidden bg-mist ${cardStyle === "minimal" ? "rounded-[12px]" : ""}`}>
                {p.Photo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={p.Photo} alt="" className="h-full w-full object-cover" />
                ) : (
                  <span className="text-[22px] font-black text-line">{p.Name.charAt(0).toUpperCase()}</span>
                )}
              </div>
              <div className={`px-2.5 py-2.5 ${type === "fashion" || type === "beauty" ? "text-center" : ""}`}>
                <p className="truncate text-[11.5px] font-bold text-ink">{p.Name}</p>
                <p className="tnum mt-0.5 text-[13px] font-black text-ink">{bdt(p.Price)}</p>
                <span className="mt-1.5 block rounded-full py-1 text-center text-[9px] font-bold text-white" style={{ background: acc.base }}>Order now</span>
              </div>
            </div>
          ))}
        </div>
      )}
      <p className="border-t border-line px-3 py-2 text-center text-[9px] text-ink-faint">Live preview — your real shop updates on save</p>
    </div>
  );
}

const ALL_SECTIONS: { id: string; name: string; blurb: string }[] = [
  { id: "announcement", name: "Announcement bar", blurb: "The thin dark line at the very top" },
  { id: "hero", name: "Hero", blurb: "Big headline, buttons and photo tiles" },
  { id: "perks", name: "Trust strip", blurb: "Delivery · cash on delivery · trusted shop" },
  { id: "categories", name: "Categories", blurb: "Shop-by-category tiles" },
  { id: "products", name: "Products", blurb: "The product grid (Best sellers)" },
  { id: "offer", name: "Offer banner", blurb: "The big dark sale banner" },
  { id: "reviews", name: "Customer reviews", blurb: "Your reviews wall (needs Reviews on below)" },
  { id: "newsletter", name: "Newsletter", blurb: "Email subscribe block" },
];
const SECTION_IDS = ALL_SECTIONS.map((x) => x.id);

interface WebFields {
  shopTemplate: string; shopFontPair: string; shopPrimary: string; shopDark: string;
  shopHeroEyebrow: string; shopHeroTitle: string; shopHeroText: string;
  shopAnnouncement: string; shopBannerEyebrow: string; shopBannerTitle: string; shopBannerText: string;
  shopSections: string[];
  shopType: string; shopTagline: string; shopAccent: string;
  shopHeroStyle: string; shopCardStyle: string; shopPhotoShape: string;
  shopHeroImages: string[]; shopOffers: string[]; shopCardBg: string; shopOfferTag: string;
  shopReviewsEnabled: boolean; shopReviewsCount: number;
  deliveryInside: number; deliveryOutside: number;
  deliveryEtaInside: string; deliveryEtaOutside: string;
  freeDeliveryAbove: number; minOrder: number;
}

function fieldsFrom(page: PPage): WebFields {
  const c = page.config;
  return {
    shopTemplate: c.shopTemplate || "classic",
    shopFontPair: c.shopFontPair || "fraunces",
    shopPrimary: c.shopPrimary || "",
    shopDark: c.shopDark || "",
    shopHeroEyebrow: c.shopHeroEyebrow || "",
    shopHeroTitle: c.shopHeroTitle || "",
    shopHeroText: c.shopHeroText || "",
    shopAnnouncement: c.shopAnnouncement || "",
    shopBannerEyebrow: c.shopBannerEyebrow || "",
    shopBannerTitle: c.shopBannerTitle || "",
    shopBannerText: c.shopBannerText || "",
    shopSections: c.shopSections && c.shopSections.length ? [...c.shopSections] : [...SECTION_IDS],
    shopType: c.shopType || "general",
    shopTagline: c.shopTagline || "",
    shopHeroImages: c.shopHeroImages && c.shopHeroImages.length ? [...c.shopHeroImages] : c.shopCover ? [c.shopCover] : [],
    shopOffers: c.shopOffers ? [...c.shopOffers] : [],
    shopCardBg: c.shopCardBg || "default",
    shopOfferTag: c.shopOfferTag || "",
    shopReviewsEnabled: c.shopReviewsEnabled === true,
    shopReviewsCount: c.shopReviewsCount || 6,
    shopAccent: c.shopAccent || "navy",
    shopHeroStyle: c.shopHeroStyle || "cover",
    shopCardStyle: c.shopCardStyle || "soft",
    shopPhotoShape: c.shopPhotoShape || "portrait",
    deliveryInside: c.deliveryInside || 0,
    deliveryOutside: c.deliveryOutside || 0,
    deliveryEtaInside: c.deliveryEtaInside || "",
    deliveryEtaOutside: c.deliveryEtaOutside || "",
    freeDeliveryAbove: c.freeDeliveryAbove || 0,
    minOrder: c.minOrder || 0,
  };
}

export default function WebsiteSettingsForm({ pages }: { pages: PPage[] }) {
  const [pageId, setPageId] = useState(pages[0]?.id || "");
  const page = pages.find((p) => p.id === pageId) || pages[0];
  const [f, setF] = useState<WebFields>(() => (page ? fieldsFrom(page) : fieldsFrom(pages[0])));
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);

  const [siteReviews, setSiteReviews] = useState<PWebsiteReview[]>(pages[0]?.reviews || []);
  const [enqOpen, setEnqOpen] = useState(false);
  const [enq, setEnq] = useState({ name: "", phone: "", need: "custom-design", message: "" });
  const [enqBusy, setEnqBusy] = useState(false);
  const [enqSent, setEnqSent] = useState(false);
  useEffect(() => {
    const p = pages.find((x) => x.id === pageId) || pages[0];
    if (p) {
      setF(fieldsFrom(p));
      setSiteReviews(p.reviews || []);
      setDirty(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pageId]);

  const sendEnquiry = async () => {
    if (!page || enqBusy) return;
    setEnqBusy(true);
    try {
      await submitEnquiry(page.id, enq);
      setEnqSent(true);
      toast.success("Enquiry sent — we will contact you soon.");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not send the enquiry. Please try again.");
    } finally {
      setEnqBusy(false);
    }
  };

  const removeReview = async (r: PWebsiteReview) => {
    if (!page) return;
    try {
      await deletePageReview(page.id, r.id);
      setSiteReviews((list) => list.filter((x) => x.id !== r.id));
      toast.success("Review removed.");
    } catch {
      toast.error("Could not remove that review. Please try again.");
    }
  };

  if (!page) return null;
  const set = <K extends keyof WebFields>(k: K, v: WebFields[K]) => {
    setF((prev) => ({ ...prev, [k]: v }));
    setDirty(true);
  };

  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const moveSection = (from: number, to: number) => {
    if (to < 0 || to >= f.shopSections.length || from === to) return;
    const next = [...f.shopSections];
    const [it] = next.splice(from, 1);
    next.splice(to, 0, it);
    set("shopSections", next);
  };
  const toggleSection = (id: string, on: boolean) =>
    set("shopSections", on ? [...f.shopSections, id] : f.shopSections.filter((x) => x !== id));

  const colorRow = (label: string, key: "shopPrimary" | "shopDark", presets: { hex: string; name: string }[], fallback: string) => (
    <div>
      <label className={labelCls}>{label}</label>
      <div className="flex flex-wrap items-center gap-2">
        {presets.map((p) => {
          const on = (f[key] || fallback).toLowerCase() === p.hex.toLowerCase();
          return (
            <button key={p.hex} type="button" title={p.name} aria-label={`${label}: ${p.name}`} onClick={() => set(key, p.hex)}
              className={`h-9 w-9 rounded-full border-2 transition ${on ? "border-accent scale-110" : "border-line"}`} style={{ background: p.hex }} />
          );
        })}
        <span className="ml-1 flex items-center gap-2">
          <input type="color" value={/^#[0-9a-fA-F]{6}$/.test(f[key]) ? f[key] : fallback} onChange={(e) => set(key, e.target.value)} className="h-9 w-11 cursor-pointer rounded-[8px] border border-line bg-panel p-0.5" aria-label={`${label} — any colour`} />
          <input value={f[key]} onChange={(e) => set(key, e.target.value)} placeholder={fallback} className="w-24 rounded-[8px] border border-line bg-panel px-2 py-1.5 text-[13px] text-ink outline-none focus:border-accent" aria-label={`${label} — hex code`} />
        </span>
      </div>
    </div>
  );

  const renderBoutiqueControls = () => (
    <div className="mt-4 rounded-[14px] border border-line px-4 py-4">
      <p className="text-[13.5px] leading-relaxed text-ink-soft">The <span className="font-semibold text-ink">Boutique</span> template — an editorial shop: serif headlines, cream and espresso, pill buttons. Make it yours below; everything updates when you save.</p>

      <div className="mt-4">
        <label className={labelCls}>Headline font</label>
        <Seg value={f.shopFontPair} options={[{ v: "fraunces", label: "Fraunces serif" }, { v: "playfair", label: "Playfair serif" }, { v: "modern", label: "Modern sans" }]} onChange={(v) => set("shopFontPair", v)} />
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        {colorRow("Main colour (buttons, stars, accents)", "shopPrimary", [
          { hex: "#D75928", name: "Burnt orange" }, { hex: "#1F5C3D", name: "Deep green" }, { hex: "#2456C8", name: "Royal blue" }, { hex: "#7A2E5A", name: "Plum" }, { hex: "#0E6E6E", name: "Teal" },
        ], "#D75928")}
        {colorRow("Dark colour (text, banner, footer)", "shopDark", [
          { hex: "#1E130E", name: "Espresso" }, { hex: "#232323", name: "Charcoal" }, { hex: "#14213D", name: "Deep navy" }, { hex: "#12291D", name: "Forest" },
        ], "#1E130E")}
      </div>

      <div className="mt-4">
        <label className={labelCls}>Announcement bar line</label>
        <input value={f.shopAnnouncement} onChange={(e) => set("shopAnnouncement", e.target.value)} className={inputCls} placeholder="e.g. Free delivery on orders over ৳1,500" />
      </div>

      <h4 className="mt-5 text-[13px] font-extrabold text-navy-deep">Hero words</h4>
      <div className="mt-2 grid gap-3">
        <div><label className={labelCls}>Small line above the headline</label><input value={f.shopHeroEyebrow} onChange={(e) => set("shopHeroEyebrow", e.target.value)} className={inputCls} placeholder="e.g. New season collection" /></div>
        <div><label className={labelCls}>Big headline (empty = your shop name)</label><input value={f.shopHeroTitle} onChange={(e) => set("shopHeroTitle", e.target.value)} className={inputCls} placeholder="e.g. Beautiful things for your home" /></div>
        <div><label className={labelCls}>Supporting sentence</label><textarea value={f.shopHeroText} onChange={(e) => set("shopHeroText", e.target.value)} className={inputCls} rows={2} placeholder="A short sentence about your shop and why customers love it" /></div>
      </div>

      <h4 className="mt-5 text-[13px] font-extrabold text-navy-deep">Offer banner words</h4>
      <div className="mt-2 grid gap-3">
        <div><label className={labelCls}>Small line</label><input value={f.shopBannerEyebrow} onChange={(e) => set("shopBannerEyebrow", e.target.value)} className={inputCls} placeholder="Limited offer" /></div>
        <div><label className={labelCls}>Banner headline (empty = your first offer below)</label><input value={f.shopBannerTitle} onChange={(e) => set("shopBannerTitle", e.target.value)} className={inputCls} placeholder="e.g. Up to 40% off selected items" /></div>
        <div><label className={labelCls}>Banner sentence</label><input value={f.shopBannerText} onChange={(e) => set("shopBannerText", e.target.value)} className={inputCls} placeholder="e.g. Seasonal sale on selected items, this week only" /></div>
      </div>

      <h4 className="mt-5 text-[13px] font-extrabold text-navy-deep">Build your page — drag to reorder</h4>
      <p className="mt-1 text-[12.5px] text-ink-faint">Drag a row by its handle, or use the arrows. Turn a section off to hide it; hidden sections wait below.</p>
      <ul className="mt-3 space-y-2">
        {f.shopSections.map((id, i) => {
          const meta = ALL_SECTIONS.find((x) => x.id === id);
          if (!meta) return null;
          return (
            <li key={id} draggable onDragStart={() => setDragIdx(i)} onDragEnd={() => setDragIdx(null)}
              onDragOver={(e) => { e.preventDefault(); if (dragIdx !== null && dragIdx !== i) { moveSection(dragIdx, i); setDragIdx(i); } }}
              className={`flex items-center gap-2.5 rounded-[12px] border px-3 py-2.5 ${dragIdx === i ? "border-accent bg-mist" : "border-line bg-panel"}`}>
              <span className="cursor-grab text-[15px] text-ink-faint" aria-hidden>⠿</span>
              <span className="min-w-0 flex-1">
                <span className="block text-[13.5px] font-bold text-ink">{meta.name}</span>
                <span className="block truncate text-[12px] text-ink-faint">{meta.blurb}</span>
              </span>
              <button type="button" aria-label={`Move ${meta.name} up`} onClick={() => moveSection(i, i - 1)} className="rounded-full border border-line px-2 py-1 text-[12px] font-bold text-ink-soft hover:bg-mist">↑</button>
              <button type="button" aria-label={`Move ${meta.name} down`} onClick={() => moveSection(i, i + 1)} className="rounded-full border border-line px-2 py-1 text-[12px] font-bold text-ink-soft hover:bg-mist">↓</button>
              <button type="button" aria-label={`Hide ${meta.name}`} onClick={() => toggleSection(id, false)} className="rounded-full bg-accent px-3 py-1 text-[12px] font-bold text-white">On</button>
            </li>
          );
        })}
      </ul>
      {SECTION_IDS.some((id) => !f.shopSections.includes(id)) && (
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          <span className="text-[12.5px] text-ink-faint">Hidden:</span>
          {ALL_SECTIONS.filter((x) => !f.shopSections.includes(x.id)).map((x) => (
            <button key={x.id} type="button" onClick={() => toggleSection(x.id, true)} className="rounded-full border border-line px-3 py-1 text-[12px] font-semibold text-ink-soft hover:bg-mist">+ {x.name}</button>
          ))}
        </div>
      )}
      <p className="mt-3 text-[12.5px] text-ink-faint">Newsletter subscribers so far: <span className="font-bold text-ink">{page.subscribers?.length || 0}</span></p>
    </div>
  );

  async function save() {
    if (!page || saving) return;
    setSaving(true);
    try {
      await patchPageConfig(page.id, { ...f, shopCover: f.shopHeroImages[0] || "" });
      setDirty(false);
      toast.success("Website settings saved — your shop wears the new look");
    } catch {
      toast.error("Could not save. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  const labelCls = "mb-1.5 block text-[12.5px] font-semibold text-ink-soft";
  const inputCls = "w-full rounded-[10px] border border-line bg-panel px-3.5 py-2.5 text-[16px] text-ink outline-none transition-colors placeholder:text-ink-faint focus:border-accent sm:text-[15px]";

  return (
    <div>
      {pages.length > 1 && (
        <div className="mb-5 flex flex-wrap items-center gap-2">
          <span className="text-[13px] font-semibold text-ink-soft">Shop:</span>
          {pages.map((p) => (
            <button key={p.id} type="button" onClick={() => setPageId(p.id)} className={`rounded-full px-3.5 py-1.5 text-[13px] font-bold ${p.id === page.id ? "bg-accent text-accent-ink" : "bg-mist text-ink-soft"}`}>
              {p.name}
            </button>
          ))}
        </div>
      )}
      <p className="text-[13.5px] text-ink-soft">
        Your public shop — customers open it at <span className="font-semibold text-ink">{page.id}.gomostha.com</span>. Dress it your way; the preview follows as you choose.
      </p>
      <div className="mt-4 grid min-w-0 grid-cols-1 items-start gap-6 [&>*]:min-w-0 lg:grid-cols-[1fr_290px]">
        <div>
          <h3 className="text-[14px] font-extrabold text-navy-deep">Shop template</h3>
          <p className="mt-1 text-[13.5px] text-ink-soft">The whole look of your shop page. Classic is gomostha's own design; Boutique is the editorial template — serif headlines, cream and espresso, pill buttons — fully yours to dress.</p>
          <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
            {([{ id: "classic", name: "Classic", blurb: "gomostha's standard shop — cards, hero styles and shop types below." },
               { id: "boutique", name: "Boutique", blurb: "The editorial template — fonts, colours, hero, banner and drag-and-drop sections." }] as const).map((t) => {
              const on = f.shopTemplate === t.id;
              return (
                <button key={t.id} type="button" onClick={() => set("shopTemplate", t.id)} aria-pressed={on}
                  className={`rounded-[12px] border px-3.5 py-3 text-left transition ${on ? "border-accent bg-mist" : "border-line bg-panel hover:border-ink-faint"}`}>
                  <span className="block text-[14px] font-bold text-ink">{t.name}</span>
                  <span className="mt-0.5 block text-[12.5px] leading-snug text-ink-soft">{t.blurb}</span>
                </button>
              );
            })}
          </div>
          {f.shopTemplate === "boutique" && renderBoutiqueControls()}

          <h3 className="mt-7 border-t border-line pt-5 text-[14px] font-extrabold text-navy-deep">What kind of shop is this?</h3>
          <p className="mt-1 text-[13.5px] text-ink-soft">Each trade shows its goods differently — pick yours and the catalogue changes its clothes.</p>
          <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
            {SHOP_TYPES.map((t) => {
              const on = f.shopType === t.id;
              return (
                <button key={t.id} type="button" onClick={() => set("shopType", t.id)} aria-pressed={on}
                  className={`rounded-[12px] border px-3.5 py-3 text-left transition ${on ? "border-accent bg-mist" : "border-line bg-panel hover:border-ink-faint"}`}>
                  <span className="block text-[14px] font-bold text-ink">{t.name}</span>
                  <span className="mt-0.5 block text-[12.5px] leading-snug text-ink-soft">{t.blurb}</span>
                </button>
              );
            })}
          </div>

          <h3 className="mt-7 border-t border-line pt-5 text-[14px] font-extrabold text-navy-deep">Hero &amp; colours</h3>
          <div className="mt-2">
            <div><label className={labelCls}>Shop tagline (hero line)</label><input value={f.shopTagline} onChange={(e) => set("shopTagline", e.target.value)} className={inputCls} placeholder="e.g. Home & decor for every Bangladeshi home" /></div>
          </div>
          <div className="mt-4">
            <label className={labelCls}>Hero photos — up to 4 (upload your own, or paste a link)</label>
            <div className="space-y-2">
              {f.shopHeroImages.map((u, i) => (
                <div key={i} className="flex items-center gap-2">
                  <span className="tnum w-5 shrink-0 text-center text-[12.5px] font-bold text-ink-faint">{i + 1}</span>
                  {u.startsWith("data:") && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={u} alt="" className="h-9 w-12 shrink-0 rounded-md object-cover ring-1 ring-line" />
                  )}
                  <input value={u.startsWith("data:") ? "" : u} onChange={(e) => { const next = [...f.shopHeroImages]; next[i] = e.target.value; set("shopHeroImages", next); }} className={inputCls} placeholder={u.startsWith("data:") ? "Your uploaded photo — it will show on the shop" : "https://…"} />
                  <button type="button" aria-label={`Remove hero photo ${i + 1}`} onClick={() => set("shopHeroImages", f.shopHeroImages.filter((_, j) => j !== i))} className="shrink-0 rounded-full border border-line px-2.5 py-1.5 text-[12px] font-bold text-bad">Remove</button>
                </div>
              ))}
              {f.shopHeroImages.length < 4 && (
                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={() => set("shopHeroImages", [...f.shopHeroImages, ""])} className="rounded-full border border-dashed border-line px-3.5 py-1.5 text-[13px] font-bold text-accent">+ Add a photo link</button>
                  <label htmlFor="hero-photo-file" className="cursor-pointer rounded-full border border-line bg-panel px-3.5 py-1.5 text-[13px] font-bold text-ink transition-colors hover:bg-mist">Upload a photo</label>
                  <input id="hero-photo-file" type="file" accept="image/*" className="hidden" onChange={async (e) => {
                    const file = e.target.files?.[0];
                    e.target.value = "";
                    if (!file) return;
                    try {
                      const dataUrl = await compressImage(file);
                      set("shopHeroImages", [...f.shopHeroImages, dataUrl]);
                      toast.success("Photo added — Save to put it on your shop.");
                    } catch {
                      toast.error("That photo could not be read. Try another one.");
                    }
                  }} />
                </div>
              )}
            </div>
            <p className="mt-1.5 text-[12.5px] text-ink-faint">Your own uploaded photos always work. A link to another website&apos;s photo may not — their server can refuse to show it here. With 2 or more photos your hero becomes a slider that moves by itself; with none, your hero wears the colour band.</p>
          </div>
          <div className="mt-4">
            <label className={labelCls}>Offer tag for every product (shown on every product card)</label>
            <input value={f.shopOfferTag} maxLength={30} onChange={(e) => set("shopOfferTag", e.target.value)} className={inputCls} placeholder="e.g. Eid offer" />
            <p className="mt-1.5 text-[12.5px] text-ink-faint">This one tag appears on all your product photos. A product&apos;s own offer tag (in Products) wins over this one.</p>
          </div>
          <div className="mt-4">
            <label className={labelCls}>Offer lines — up to 3 (shown as your shop&apos;s offer section)</label>
            <div className="space-y-2">
              {f.shopOffers.map((t, i) => (
                <div key={i} className="flex items-center gap-2">
                  <span className="tnum w-5 shrink-0 text-center text-[12.5px] font-bold text-ink-faint">{i + 1}</span>
                  <input value={t} maxLength={60} onChange={(e) => { const next = [...f.shopOffers]; next[i] = e.target.value; set("shopOffers", next); }} className={inputCls} placeholder="e.g. Eid offer — 20% off everything" />
                  <button type="button" aria-label={`Remove offer ${i + 1}`} onClick={() => set("shopOffers", f.shopOffers.filter((_, j) => j !== i))} className="shrink-0 rounded-full border border-line px-2.5 py-1.5 text-[12px] font-bold text-bad">Remove</button>
                </div>
              ))}
              {f.shopOffers.length < 3 && (
                <button type="button" onClick={() => set("shopOffers", [...f.shopOffers, ""])} className="rounded-full border border-dashed border-line px-3.5 py-1.5 text-[13px] font-bold text-accent">+ Add an offer tag</button>
              )}
            </div>
          </div>
          <div className="mt-4">
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-[14px] font-semibold text-ink">Customer reviews section</span>
              <button type="button" role="switch" aria-checked={f.shopReviewsEnabled} onClick={() => set("shopReviewsEnabled", !f.shopReviewsEnabled)} className={`relative ml-auto h-[26px] w-[46px] flex-none rounded-full transition ${f.shopReviewsEnabled ? "bg-[var(--good,#177a3d)]" : "bg-line"}`} style={f.shopReviewsEnabled ? { backgroundColor: "#177a3d" } : undefined}>
                <span className={`absolute top-[3px] h-5 w-5 rounded-full bg-white shadow transition-all ${f.shopReviewsEnabled ? "left-[23px]" : "left-[3px]"}`} />
              </button>
            </div>
            <p className="mt-1.5 text-[12.5px] text-ink-faint">Shows a reviews wall on your shop: your Facebook Page reviews plus reviews customers write on the website, newest first.</p>
            {f.shopReviewsEnabled && (
              <div className="mt-3 flex items-center gap-2.5">
                <label className="text-[13px] font-semibold text-ink-soft" htmlFor="rev-count">How many to show</label>
                <input id="rev-count" type="number" min={1} max={12} value={f.shopReviewsCount} onChange={(e) => set("shopReviewsCount", Math.min(12, Math.max(1, Number(e.target.value) || 6)))} className={`${inputCls} w-[76px]`} />
                <span className="text-[12.5px] text-ink-faint">(1–12)</span>
              </div>
            )}
            {siteReviews.length > 0 && (
              <div className="mt-3.5 space-y-2">
                <p className="text-[12.5px] font-bold uppercase tracking-wide text-ink-faint">Reviews written on your website</p>
                {siteReviews.map((r) => (
                  <div key={r.id} className="flex items-start gap-3 rounded-[12px] border border-line px-3.5 py-2.5">
                    <div className="min-w-0 flex-1">
                      <p className="text-[13.5px] font-bold text-ink">{r.name} <span className="ml-1 font-semibold text-[#b45309]">{"★".repeat(r.rating)}</span>{r.role ? <span className="ml-1.5 text-[12px] font-normal text-ink-faint">{r.role}</span> : null}</p>
                      <p className="line-clamp-2 text-[13px] text-ink-soft">{r.text}</p>
                    </div>
                    <button type="button" onClick={() => removeReview(r)} className="shrink-0 rounded-full border border-line px-2.5 py-1 text-[12px] font-bold text-bad">Remove</button>
                  </div>
                ))}
                <p className="text-[12px] text-ink-faint">Facebook reviews stay on Facebook — hide them by turning the section off or lowering the count.</p>
              </div>
            )}
          </div>
          <div className="mt-4 space-y-3.5">
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-[14px] font-semibold text-ink">Hero &amp; button colour</span>
              <span className="ml-auto flex items-center gap-2">
                {ACCENT_SWATCHES.map(([key, hex, name]) => {
                  const on = f.shopAccent === key;
                  return (
                    <button key={key} type="button" title={name} aria-label={`Accent ${name}`} aria-pressed={on} onClick={() => set("shopAccent", key)}
                      className="h-9 w-9 rounded-full transition hover:scale-105"
                      style={{ background: hex, boxShadow: on ? `0 0 0 2px var(--panel), 0 0 0 4.5px ${hex}` : undefined }} />
                  );
                })}
                <span className="w-14 text-[13px] font-semibold capitalize text-ink-soft">{f.shopAccent}</span>
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-[14px] font-semibold text-ink">Hero style</span>
              <span className="ml-auto min-w-0 max-w-full"><Seg value={f.shopHeroStyle} options={[{ v: "cover", label: "Cover band" }, { v: "clean", label: "Clean" }]} onChange={(v) => set("shopHeroStyle", v)} /></span>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-[14px] font-semibold text-ink">Product card style</span>
              <span className="ml-auto min-w-0 max-w-full"><Seg value={f.shopCardStyle} options={[{ v: "soft", label: "Soft" }, { v: "sharp", label: "Sharp" }, { v: "minimal", label: "Minimal" }, { v: "bazaar", label: "Bazaar list" }]} onChange={(v) => set("shopCardStyle", v)} /></span>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-[14px] font-semibold text-ink">Product photo shape</span>
              <span className="ml-auto min-w-0 max-w-full"><Seg value={f.shopPhotoShape} options={[{ v: "portrait", label: "Portrait" }, { v: "square", label: "Square" }]} onChange={(v) => set("shopPhotoShape", v)} /></span>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-[14px] font-semibold text-ink">Card background — all products</span>
              <span className="no-scrollbar ml-auto flex min-w-0 max-w-full items-center gap-2 overflow-x-auto py-0.5">
                {CARD_BG_OPTIONS.map((o) => {
                  const on = f.shopCardBg === o.key;
                  return (
                    <button key={o.key} type="button" title={o.name} aria-label={`Card background ${o.name}`} aria-pressed={on} onClick={() => set("shopCardBg", o.key)}
                      className="flex h-9 w-9 flex-none items-center justify-center rounded-full border border-line text-[10px] font-black text-ink-soft transition hover:scale-105"
                      style={{ background: o.hex || "var(--panel)", boxShadow: on ? `0 0 0 2px var(--panel), 0 0 0 4.5px var(--accent)` : undefined }}>
                      {o.hex ? "" : "A"}
                    </button>
                  );
                })}
                <span className="w-14 text-[13px] font-semibold text-ink-soft">{CARD_BG_OPTIONS.find((o) => o.key === f.shopCardBg)?.name || "Theme"}</span>
              </span>
            </div>
            <p className="text-[12.5px] text-ink-faint">Some trades dress their own cards — clothes always use tall photos, grocery always uses list cards — whatever you pick here. A single product can wear its own card colour instead: Products → Manage → Card background.</p>
          </div>

          <h3 className="mt-7 border-t border-line pt-5 text-[14px] font-extrabold text-navy-deep">Delivery information</h3>
          <p className="mt-1 text-[13.5px] text-ink-soft">Shown on your shop and told to customers by the agent — one truth, kept in one place.</p>
          <div className="mt-2 grid gap-4 sm:grid-cols-2">
            <div><label className={labelCls}>Delivery charge — inside the city (BDT)</label><input type="number" min={0} value={f.deliveryInside} onChange={(e) => set("deliveryInside", Number(e.target.value) || 0)} className={`${inputCls} tnum`} /></div>
            <div><label className={labelCls}>Delivery charge — outside (BDT)</label><input type="number" min={0} value={f.deliveryOutside} onChange={(e) => set("deliveryOutside", Number(e.target.value) || 0)} className={`${inputCls} tnum`} /></div>
            <div><label className={labelCls}>Delivery time — inside</label><input value={f.deliveryEtaInside} onChange={(e) => set("deliveryEtaInside", e.target.value)} className={inputCls} placeholder="e.g. 24 hours" /></div>
            <div><label className={labelCls}>Delivery time — outside</label><input value={f.deliveryEtaOutside} onChange={(e) => set("deliveryEtaOutside", e.target.value)} className={inputCls} placeholder="e.g. 2–3 days" /></div>
            <div><label className={labelCls}>Free delivery above (BDT, 0 = never)</label><input type="number" min={0} value={f.freeDeliveryAbove} onChange={(e) => set("freeDeliveryAbove", Number(e.target.value) || 0)} className={`${inputCls} tnum`} /></div>
            <div><label className={labelCls}>Minimum order (BDT, 0 = none)</label><input type="number" min={0} value={f.minOrder} onChange={(e) => set("minOrder", Number(e.target.value) || 0)} className={`${inputCls} tnum`} /></div>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button type="button" onClick={save} disabled={!dirty || saving} className="rounded-[10px] bg-accent px-5 py-2.5 text-[14.5px] font-bold text-accent-ink transition-opacity hover:opacity-90 disabled:opacity-50">
              {saving ? "Saving…" : "Save website settings"}
            </button>
            <span className="text-[13px] text-ink-soft">{dirty ? "Unsaved changes — your shop still wears the old look." : "Everything here is saved."}</span>
          </div>

          {/* Service enquiry — custom design, domain, hosting (owner, 2026-12-06) */}
          <div className="mt-6 rounded-[14px] border border-line px-4 py-4">
            <p className="text-[14.5px] font-bold text-ink">Want a fully custom website?</p>
            <p className="mt-1 text-[13px] leading-relaxed text-ink-soft">The gomostha team can design a custom website for your business, set up your own domain name, and host it for you — beyond this shop.</p>
            {enqSent ? (
              <p className="mt-3 rounded-[10px] bg-mist px-3.5 py-2.5 text-[13.5px] font-semibold text-ink">Enquiry received — thank you. We will call you soon to talk about your website.</p>
            ) : !enqOpen ? (
              <button type="button" onClick={() => setEnqOpen(true)} className="mt-3 rounded-full bg-accent px-4 py-2 text-[13px] font-bold text-white transition hover:opacity-90">Enquire for custom design, domain &amp; hosting</button>
            ) : (
              <div className="mt-3 grid gap-3">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div><label className={labelCls}>Your name</label><input value={enq.name} onChange={(e) => setEnq({ ...enq, name: e.target.value })} className={inputCls} placeholder="e.g. Arif Rahman" /></div>
                  <div><label className={labelCls}>Phone / WhatsApp</label><input value={enq.phone} onChange={(e) => setEnq({ ...enq, phone: e.target.value })} className={inputCls} placeholder="01XXXXXXXXX" /></div>
                </div>
                <div>
                  <label className={labelCls}>What do you need?</label>
                  <div className="flex flex-wrap gap-1.5">
                    {([["custom-design", "Custom website design"], ["domain", "Domain"], ["hosting", "Hosting"], ["everything", "Everything"]] as const).map(([v, label]) => (
                      <button key={v} type="button" onClick={() => setEnq({ ...enq, need: v })} className={`rounded-full border px-3 py-1.5 text-[12.5px] font-semibold transition ${enq.need === v ? "border-accent bg-accent text-white" : "border-line bg-panel text-ink hover:bg-mist"}`}>{label}</button>
                    ))}
                  </div>
                </div>
                <div><label className={labelCls}>Anything we should know? (optional)</label><textarea value={enq.message} onChange={(e) => setEnq({ ...enq, message: e.target.value })} className={inputCls} rows={2} placeholder="e.g. I want a website like my Facebook Page, with my own .com domain" /></div>
                <div className="flex gap-2">
                  <button type="button" onClick={sendEnquiry} disabled={enqBusy} className="rounded-full bg-accent px-4 py-2 text-[13px] font-bold text-white transition hover:opacity-90 disabled:opacity-50">{enqBusy ? "Sending…" : "Send enquiry"}</button>
                  <button type="button" onClick={() => setEnqOpen(false)} className="rounded-full border border-line px-4 py-2 text-[13px] font-bold text-ink-soft transition hover:bg-mist">Cancel</button>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="lg:sticky lg:top-4">
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-faint">Live preview</p>
          <ShopPreview
            name={page.name}
            tagline={f.shopTagline || page.description || ""}
            accent={f.shopAccent}
            heroStyle={f.shopHeroStyle}
            cardStyle={f.shopCardStyle}
            photoShape={f.shopPhotoShape}
            type={f.shopType}
            products={page.products}
            heroImages={f.shopHeroImages.filter((u) => u.trim())}
            offers={f.shopOffers.filter((t) => t.trim())}
            cardBg={f.shopCardBg}
          />
          {f.shopTemplate === "boutique" && <p className="mt-2 text-[12.5px] leading-relaxed text-ink-faint">The preview shows the Classic look. For Boutique, save and open your shop — it wears the template live.</p>}
        </div>
      </div>
    </div>
  );
}
