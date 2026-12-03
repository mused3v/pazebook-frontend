"use client";

/**
 * Shop website settings — the public shop's type, look and delivery
 * information, with a live preview. Lives in dashboard Settings
 * (owner rule, 2026-12-03: website settings belong in Settings,
 * not in Page setup). One form per owner; a Page picker appears
 * when the owner has more than one Page.
 */
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { patchPageConfig, type PPage, type PProduct } from "@/api-service/api-service";

export const SHOP_TYPES: { id: string; name: string; blurb: string }[] = [
  { id: "general", name: "General", blurb: "The all-purpose shop — suits anything you sell." },
  { id: "fashion", name: "Clothes & fashion", blurb: "Tall photos, clean centred cards — made for wearables." },
  { id: "grocery", name: "Grocery & food", blurb: "List cards, discount badges and search — like a modern bazaar." },
  { id: "beauty", name: "Cosmetics & beauty", blurb: "Soft, airy, centred cards with extra-round photos." },
  { id: "plants", name: "Plants & trees", blurb: "Calm and roomy, square photos, gentle spacing." },
  { id: "craft", name: "Handmade & craft", blurb: "Editorial bordered cards — a maker's catalogue feel." },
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
export function ShopPreview({ name, tagline, accent, heroStyle, cardStyle, photoShape, type, products }: {
  name: string; tagline: string; accent: string; heroStyle: string; cardStyle: string; photoShape: string; type: string;
  products: PProduct[];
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
      {heroStyle === "clean" ? (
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
      <div className="flex gap-1.5 px-3 pt-3">
        <span className="rounded-full bg-mist px-2 py-1 text-[9px] font-semibold text-ink-soft">Inside Dhaka ৳60</span>
        <span className="rounded-full bg-mist px-2 py-1 text-[9px] font-semibold text-ink-soft">Cash on delivery</span>
      </div>
      {type === "grocery" || cardStyle === "bazaar" ? (
        <div className="space-y-2.5 px-3 py-3">
          {items.map((p) => (
            <div key={p.ID} className="relative flex gap-2.5 rounded-[12px] bg-panel p-2.5 ring-1 ring-line">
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
            <div key={p.ID} className={shell}>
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

interface WebFields {
  shopType: string; shopTagline: string; shopCover: string; shopAccent: string;
  shopHeroStyle: string; shopCardStyle: string; shopPhotoShape: string;
  deliveryInside: number; deliveryOutside: number;
  deliveryEtaInside: string; deliveryEtaOutside: string;
  freeDeliveryAbove: number; minOrder: number;
}

function fieldsFrom(page: PPage): WebFields {
  const c = page.config;
  return {
    shopType: c.shopType || "general",
    shopTagline: c.shopTagline || "",
    shopCover: c.shopCover || "",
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

  useEffect(() => {
    const p = pages.find((x) => x.id === pageId) || pages[0];
    if (p) {
      setF(fieldsFrom(p));
      setDirty(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pageId]);

  if (!page) return null;
  const set = <K extends keyof WebFields>(k: K, v: WebFields[K]) => {
    setF((prev) => ({ ...prev, [k]: v }));
    setDirty(true);
  };

  async function save() {
    if (!page || saving) return;
    setSaving(true);
    try {
      await patchPageConfig(page.id, { ...f });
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
      <div className="mt-4 grid items-start gap-6 lg:grid-cols-[1fr_290px]">
        <div>
          <h3 className="text-[14px] font-extrabold text-navy-deep">What kind of shop is this?</h3>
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
          <div className="mt-2 grid gap-4 sm:grid-cols-2">
            <div><label className={labelCls}>Shop tagline (hero line)</label><input value={f.shopTagline} onChange={(e) => set("shopTagline", e.target.value)} className={inputCls} placeholder="e.g. Home & decor for every Bangladeshi home" /></div>
            <div><label className={labelCls}>Hero cover photo link (optional)</label><input value={f.shopCover} onChange={(e) => set("shopCover", e.target.value)} className={inputCls} placeholder="https://…" /></div>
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
            <p className="text-[12.5px] text-ink-faint">Some trades dress their own cards — clothes always use tall photos, grocery always uses list cards — whatever you pick here.</p>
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
          />
        </div>
      </div>
    </div>
  );
}
