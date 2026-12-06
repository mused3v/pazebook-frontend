"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import {
  adjustStock, fetchPages, fetchStockMoves, patchPageConfig, suggestProductDescription,
  type PPage, type PProduct, type PStockMove,
} from "@/api-service/api-service";
import { CARD_BG_OPTIONS } from "@/components/shop/card-bg";
import { compressImage } from "./compress-image";
import { ApiError, clearSession } from "@/api-service/interceptor";
import OwnerNav from "./OwnerNav";

/* Products tab (Phase A, 2026-12-02): the owner's stock room. Products
   are managed here as a business catalogue — not buried in agent
   teaching — with truthful stock: sales take stock, cancels restore
   it, and every movement is written in the log below. Details are
   edited inline; stock moves through the adjust endpoint so each
   change is recorded with its reason. */

const tk = (n: number) => `৳${Math.round(n).toLocaleString("en-IN")}`;

const REASON_LABEL: Record<PStockMove["reason"], string> = {
  sale: "Sold", restore: "Restored", adjust: "Adjusted", set: "Counted & set",
};

function timeLabel(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleString("en-GB", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Dhaka" });
}

function stockChip(p: PProduct) {
  if (p.Stock <= 0) return <span className="rounded-full bg-bad/10 px-2 py-0.5 text-[11px] font-bold text-bad">Out of stock</span>;
  if (p.Stock <= 5) return <span className="rounded-full bg-warn/15 px-2 py-0.5 text-[11px] font-bold text-warn">Low — {p.Stock} left</span>;
  return <span className="rounded-full bg-good/10 px-2 py-0.5 text-[11px] font-bold text-good">In stock</span>;
}

/** Dynamic variant groups editor (owner, 2026-12-06): the owner adds
 *  their own groups per product — Weight, Storage, Material — each
 *  with comma-separated options. When a product has groups, the shop
 *  shows them instead of the Sizes/Colours fields. */
type GroupDraft = { name: string; options: string };
function parseGroups(drafts: GroupDraft[]): { name: string; options: string[] }[] {
  return drafts
    .map((g) => ({
      name: g.name.trim().slice(0, 30),
      options: g.options.split(",").map((x) => x.trim().slice(0, 40)).filter((x, i, a) => x.length > 0 && a.indexOf(x) === i).slice(0, 12),
    }))
    .filter((g) => g.name && g.options.length > 0)
    .slice(0, 5);
}
function VariantGroupsEditor({ groups, onChange }: { groups: GroupDraft[]; onChange: (g: GroupDraft[]) => void }) {
  const set = (i: number, patch: Partial<GroupDraft>) => onChange(groups.map((g, x) => (x === i ? { ...g, ...patch } : g)));
  return (
    <div>
      <span className="mb-1 block text-[11.5px] font-semibold text-ink-soft">Variant groups (optional — this product's own choices)</span>
      {groups.map((g, i) => (
        <div key={i} className="mb-2 flex flex-wrap items-center gap-2">
          <input value={g.name} onChange={(e) => set(i, { name: e.target.value })} placeholder="Group — e.g. Weight" className="w-full rounded-lg sm:w-36 border border-line bg-panel px-3 py-2 text-[16px] text-ink outline-none focus:border-accent sm:text-[14px]" />
          <input value={g.options} onChange={(e) => set(i, { options: e.target.value })} placeholder="Options — e.g. 500g, 1kg" className="min-w-44 flex-1 rounded-lg border border-line bg-panel px-3 py-2 text-[16px] text-ink outline-none focus:border-accent sm:text-[14px]" />
          <button type="button" onClick={() => onChange(groups.filter((_, x) => x !== i))} aria-label="Remove variant group" className="flex h-8 w-8 items-center justify-center rounded-full bg-mist text-[13px] font-bold text-ink-soft hover:text-bad">✕</button>
        </div>
      ))}
      {groups.length < 5 && (
        <button type="button" onClick={() => onChange([...groups, { name: "", options: "" }])} className="rounded-full border border-line px-3.5 py-1.5 text-[12.5px] font-bold text-ink transition hover:bg-mist">+ Add variant group</button>
      )}
      <p className="mt-1.5 text-[12px] leading-relaxed text-ink-faint">Give this product its own choices — food: Weight (500g, 1kg); gadgets: Storage (128GB, 256GB); furniture: Material. If you add groups, they are shown on the shop <span className="font-semibold">instead of</span> Sizes/Colours above.</p>
    </div>
  );
}

export default function ProductsMain() {
  const [pages, setPages] = useState<PPage[]>([]);
  const [page, setPage] = useState<PPage | null>(null);
  const [moves, setMoves] = useState<PStockMove[]>([]);
  const [loading, setLoading] = useState(true);
  const [openId, setOpenId] = useState<string | null>(null);
  const [delConfirm, setDelConfirm] = useState(false);
  const [edit, setEdit] = useState<{ Name: string; Price: string; OldPrice: string; Size: string; Color: string; setTo: string; note: string; CardBg: string; Photo: string; Rating: string; OfferTag: string; Category: string; Description: string; Variants: GroupDraft[] } | null>(null);
  const [busy, setBusy] = useState(false);
  /* Manual add (owner, 2026-12-04): a plain by-hand form right here in
     the Products tab — the other doors (photo, paste, import) all
     live somewhere else, and owners looked for this one first. */
  const [addOpen, setAddOpen] = useState(false);
  const [add, setAdd] = useState({ Name: "", Price: "", OldPrice: "", Size: "", Color: "", Stock: "", Photo: "", Rating: "", OfferTag: "", Category: "", Description: "", Variants: [] as GroupDraft[] });
  const [newCat, setNewCat] = useState("");

  useEffect(() => {
    (async () => {
      try {
        const list = await fetchPages();
        setPages(list);
        if (list.length) setPage(list[0]);
      } catch (err) {
        if (err instanceof ApiError && err.status === 401) {
          clearSession();
          window.location.href = "/owner/login?next=/owner/products";
          return;
        }
        toast.error("Could not load your pages. Please refresh.");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const loadMoves = useCallback(async (pageId: string) => {
    setMoves(await fetchStockMoves(pageId));
  }, []);

  useEffect(() => {
    if (page) loadMoves(page.id);
  }, [page, loadMoves]);

  function refreshPage(updated: PPage) {
    setPage(updated);
    setPages((ps) => ps.map((p) => (p.id === updated.id ? updated : p)));
  }

  async function stepStock(p: PProduct, delta: number) {
    if (!page || busy) return;
    setBusy(true);
    try {
      const updated = await adjustStock(page.id, p.ID, { delta });
      refreshPage({ ...page, products: page.products.map((x) => (x.ID === p.ID ? updated : x)) });
      loadMoves(page.id);
    } catch {
      toast.error("Could not change the stock. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  function openEditor(p: PProduct) {
    setDelConfirm(false);
    if (openId === p.ID) { setOpenId(null); setEdit(null); return; }
    setOpenId(p.ID);
    setEdit({
      Name: p.Name, Price: String(p.Price), OldPrice: p.OldPrice ? String(p.OldPrice) : "",
      Rating: p.Rating ? String(p.Rating) : "", OfferTag: p.OfferTag || "",
      Size: p.Size || "", Color: p.Color || "", setTo: String(p.Stock), note: "",
      CardBg: p.CardBg || "default", Photo: p.Photo || "", Category: p.Category || "", Description: p.Description || "",
      Variants: (p.Variants || []).map((g) => ({ name: g.name, options: g.options.join(", ") })),
    });
  }

  const [suggesting, setSuggesting] = useState(false);
  async function suggestFor(target: "add" | "edit") {
    if (!page || suggesting) return;
    const src = target === "add" ? add : edit;
    if (!src) return;
    if (!src.Name.trim()) { toast.error("Give the product a name first — the suggestion is written from it."); return; }
    setSuggesting(true);
    try {
      const { description, ai } = await suggestProductDescription(page.id, {
        name: src.Name.trim(),
        category: src.Category || undefined,
        price: Math.round(Number(src.Price) || 0) || undefined,
        oldPrice: Math.round(Number(src.OldPrice) || 0) || undefined,
        size: src.Size || undefined,
        color: src.Color || undefined,
      });
      if (target === "add") setAdd((cur) => ({ ...cur, Description: description }));
      else setEdit((cur) => (cur ? { ...cur, Description: description } : cur));
      toast.success(ai ? "AI draft added — edit it any way you like." : "Draft added — edit it any way you like.");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not get a suggestion. Please try again.");
    } finally {
      setSuggesting(false);
    }
  }

  async function saveEditor(p: PProduct) {
    if (!page || !edit || busy) return;
    const name = edit.Name.trim();
    const price = Math.round(Number(edit.Price) || 0);
    if (!name) { toast.error("The product needs a name."); return; }
    if (price <= 0) { toast.error("Set a real price — the shop cannot sell a ৳0 product."); return; }
    setBusy(true);
    try {
      /* Stock goes through the adjust endpoint first (logged), then
         the details through the normal config save. */
      const setTo = Math.round(Number(edit.setTo) || 0);
      let current = p;
      if (setTo !== p.Stock) {
        current = await adjustStock(page.id, p.ID, { setTo, note: edit.note.trim() || undefined });
      }
      const old = Math.round(Number(edit.OldPrice) || 0);
      const edited: PProduct = {
        ...current, Name: name, Price: price,
        ...(old > price ? { OldPrice: old } : { OldPrice: undefined }),
        Size: edit.Size.trim(), Color: edit.Color.trim(),
        ...(edit.CardBg && edit.CardBg !== "default" ? { CardBg: edit.CardBg } : { CardBg: undefined }),
        ...((() => { const r = Number(edit.Rating); return Number.isFinite(r) && r > 0 ? { Rating: Math.min(5, Math.round(r * 10) / 10) } : { Rating: undefined }; })()),
        ...(edit.OfferTag.trim() ? { OfferTag: edit.OfferTag.trim() } : { OfferTag: undefined }),
        ...(edit.Photo.trim() ? { Photo: edit.Photo.trim() } : { Photo: undefined }),
        ...(edit.Category ? { Category: edit.Category } : { Category: undefined }),
        ...(edit.Description.trim() ? { Description: edit.Description.trim().slice(0, 600) } : { Description: undefined }),
        ...((() => { const v = parseGroups(edit.Variants); return v.length ? { Variants: v } : { Variants: undefined }; })()),
      };
      const merged = page.products.map((x) => (x.ID === p.ID ? edited : x));
      const updated = await patchPageConfig(page.id, { products: merged });
      refreshPage(updated);
      loadMoves(page.id);
      setOpenId(null);
      setEdit(null);
      toast.success(`${name} updated.`);
    } catch {
      toast.error("Could not save. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function addProduct() {
    if (!page || busy) return;
    const name = add.Name.trim();
    const price = Math.round(Number(add.Price) || 0);
    if (!name) { toast.error("Give the product a name."); return; }
    if (price <= 0) { toast.error("Set a real price — the shop cannot sell a ৳0 product."); return; }
    const oldPrice = Math.round(Number(add.OldPrice) || 0);
    const photo = add.Photo.trim();
    const product: PProduct = {
      ID: `p-hand-${Date.now().toString(36)}`,
      Name: name, Price: price,
      ...(oldPrice > price ? { OldPrice: oldPrice } : {}),
      Size: add.Size.trim() || "Standard", Color: add.Color.trim(),
      Stock: Math.max(0, Math.round(Number(add.Stock) || 0)),
      ...(photo ? { Photo: photo } : {}),
      ...((() => { const r = Number(add.Rating); return Number.isFinite(r) && r > 0 ? { Rating: Math.min(5, r) } : {}; })()),
      ...(add.OfferTag.trim() ? { OfferTag: add.OfferTag.trim().slice(0, 30) } : {}),
      ...(add.Category ? { Category: add.Category } : {}),
      ...(add.Description.trim() ? { Description: add.Description.trim().slice(0, 600) } : {}),
      ...((() => { const v = parseGroups(add.Variants); return v.length ? { Variants: v } : {}; })()),
    };
    setBusy(true);
    try {
      const updated = await patchPageConfig(page.id, { products: [...page.products, product] });
      refreshPage(updated);
      loadMoves(page.id);
      setAdd({ Name: "", Price: "", OldPrice: "", Size: "", Color: "", Stock: "", Photo: "", Rating: "", OfferTag: "", Category: "", Description: "", Variants: [] });
      setAddOpen(false);
      toast.success(`${name} added to your shop.`);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not save. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function deleteProduct(p: PProduct) {
    if (!page || busy) return;
    setBusy(true);
    try {
      const updated = await patchPageConfig(page.id, { products: page.products.filter((x) => x.ID !== p.ID) });
      refreshPage(updated);
      loadMoves(page.id);
      setOpenId(null);
      setEdit(null);
      setDelConfirm(false);
      toast.success(`${p.Name} deleted — out of your shop and your agent's offers. Old orders stay in your history.`);
    } catch {
      toast.error("Could not delete. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  const categories = page?.config.shopCategories ?? [];
  async function saveCategories(next: string[]) {
    if (!page || busy) return;
    setBusy(true);
    try {
      const updated = await patchPageConfig(page.id, { shopCategories: next });
      refreshPage(updated);
      toast.success("Categories saved.");
    } catch {
      toast.error("Could not save categories. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  const products = page?.products ?? [];
  const stockValue = products.reduce((a, p) => a + p.Price * Math.max(0, p.Stock), 0);
  const lowCount = products.filter((p) => p.Stock > 0 && p.Stock <= 5).length;
  const outCount = products.filter((p) => p.Stock <= 0).length;

  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 pb-28 sm:pb-16">
      <header className="pb-4 pt-6">
        <h1 className="text-[22px] font-extrabold tracking-tight text-navy-deep">Products & stock</h1>
        <p className="mt-1 text-[14px] text-ink-soft">Your catalogue and its real stock — sales take stock, cancelled orders give it back.</p>
      </header>
      <OwnerNav />

      {pages.length > 1 && (
        <div className="no-scrollbar -mx-4 mb-4 flex gap-1.5 overflow-x-auto px-4">
          {pages.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => { setPage(p); setOpenId(null); setEdit(null); }}
              className={`flex-none whitespace-nowrap rounded-full border px-3.5 py-1.5 text-[13px] font-semibold ${page?.id === p.id ? "border-accent bg-accent/10 text-navy-deep" : "border-line bg-panel text-ink-soft"}`}
            >
              {p.name}
            </button>
          ))}
        </div>
      )}

      {loading ? (
        <p className="py-10 text-center text-[14px] text-ink-faint">Loading…</p>
      ) : !page ? (
        <p className="py-10 text-center text-[14px] text-ink-faint">No Page yet — apply or add a Page first.</p>
      ) : (
        <>
          {/* Summary strip */}
          <section className="grid grid-cols-2 overflow-hidden rounded-2xl border border-line bg-panel lg:grid-cols-4">
            {[
              ["Products", String(products.length)],
              ["Stock value", tk(stockValue)],
              ["Low stock", String(lowCount)],
              ["Out of stock", String(outCount)],
            ].map(([label, value], i) => (
              <div key={label} className={`px-4 py-3.5 sm:px-6 sm:py-4 ${i > 0 ? "border-l border-line" : ""} ${i >= 2 ? "max-lg:border-t max-lg:border-line" : ""} ${i === 2 ? "max-lg:border-l-0" : ""}`}>
                <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-faint">{label}</div>
                <div className="tnum mt-0.5 text-[24px] font-extrabold text-navy-deep">{value}</div>
              </div>
            ))}
          </section>

          {/* Add doors */}
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" aria-expanded={addOpen} onClick={() => setAddOpen((v) => !v)} className="rounded-full bg-accent px-4 py-1.5 text-[13px] font-bold text-white shadow-sm transition hover:opacity-90">Add product</button>
            <Link href="/owner/pos" className="rounded-full border border-line bg-panel px-3.5 py-1.5 text-[13px] font-semibold text-ink transition-colors hover:bg-mist">Sell — point of sale</Link>
            <button type="button" onClick={() => window.dispatchEvent(new CustomEvent("gomostha-ai:open"))} className="rounded-full border border-line bg-panel px-3.5 py-1.5 text-[13px] font-semibold text-ink transition-colors hover:bg-mist">Add by photo — gomostha ai</button>
            <Link href="/owner/setup" className="rounded-full border border-line bg-panel px-3.5 py-1.5 text-[13px] font-semibold text-ink transition-colors hover:bg-mist">Paste a price list — Page setup</Link>
            <button type="button" onClick={() => window.dispatchEvent(new CustomEvent("gomostha-ai:open"))} className="rounded-full border border-line bg-panel px-3.5 py-1.5 text-[13px] font-semibold text-ink transition-colors hover:bg-mist">Import from Facebook — gomostha ai</button>
          </div>

          {/* Categories — created by the owner; products join one, the shop filters by them */}
          <section className="mt-4 rounded-2xl border border-line bg-panel p-4 sm:p-5" aria-label="Product categories">
            <h2 className="text-[15px] font-extrabold text-navy-deep">Categories</h2>
            <p className="mt-0.5 text-[13px] text-ink-soft">Create your shop&apos;s categories here — then put each product in one (in Add product or Manage). Your shop shows a category row so customers can filter.</p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {categories.map((c) => (
                <span key={c} className="inline-flex items-center gap-1.5 rounded-full border border-line bg-mist px-3 py-1.5 text-[13px] font-semibold text-ink">
                  {c}
                  <button type="button" aria-label={`Remove category ${c}`} disabled={busy} onClick={() => saveCategories(categories.filter((x) => x !== c))} className="text-[14px] font-bold leading-none text-bad">×</button>
                </span>
              ))}
              {categories.length === 0 && <span className="text-[13px] text-ink-faint">No categories yet.</span>}
            </div>
            <div className="mt-3 flex max-w-[420px] gap-2">
              <input value={newCat} onChange={(e) => setNewCat(e.target.value)} maxLength={40} placeholder="e.g. Kurti, Three-piece, Saree" className="min-w-0 flex-1 rounded-lg border border-line bg-panel px-3 py-2 text-[16px] text-ink outline-none focus:border-accent sm:text-[14px]" />
              <button type="button" disabled={busy || !newCat.trim()} onClick={() => { const v = newCat.trim(); if (!v) return; if (categories.some((x) => x.toLowerCase() === v.toLowerCase())) { toast.error("That category already exists."); return; } setNewCat(""); saveCategories([...categories, v]); }} className="flex-none rounded-full bg-accent px-4 py-2 text-[13.5px] font-bold text-white transition hover:opacity-90 disabled:opacity-50">Add</button>
            </div>
          </section>

          {/* Manual add form */}
          {addOpen && (
            <section className="mt-4 rounded-2xl border border-line bg-panel p-4 sm:p-5" aria-label="Add a product by hand">
              <h2 className="text-[15px] font-extrabold text-navy-deep">Add a product by hand</h2>
              <p className="mt-0.5 text-[13px] text-ink-soft">Name it, price it, count the stock — it goes on sale in your shop right away.</p>
              <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-1 block text-[11.5px] font-semibold text-ink-soft">Name</span>
                  <input value={add.Name} onChange={(e) => setAdd({ ...add, Name: e.target.value })} placeholder="e.g. Cotton kurti" className="w-full rounded-lg border border-line bg-panel px-3 py-2 text-[16px] text-ink outline-none focus:border-accent sm:text-[14px]" />
                </label>
                <label className="block">
                  <span className="mb-1 block text-[11.5px] font-semibold text-ink-soft">Price (৳)</span>
                  <input value={add.Price} onChange={(e) => setAdd({ ...add, Price: e.target.value })} inputMode="numeric" placeholder="e.g. 2000" className="w-full rounded-lg border border-line bg-panel px-3 py-2 text-[16px] text-ink outline-none focus:border-accent sm:text-[14px]" />
                </label>
                <label className="block">
                  <span className="mb-1 block text-[11.5px] font-semibold text-ink-soft">Old price (৳, optional — shows as a saving)</span>
                  <input value={add.OldPrice} onChange={(e) => setAdd({ ...add, OldPrice: e.target.value })} inputMode="numeric" className="w-full rounded-lg border border-line bg-panel px-3 py-2 text-[16px] text-ink outline-none focus:border-accent sm:text-[14px]" />
                </label>
                <label className="block">
                  <span className="mb-1 block text-[11.5px] font-semibold text-ink-soft">Rating (0–5, optional — stars on the shop card)</span>
                  <input value={add.Rating} onChange={(e) => setAdd({ ...add, Rating: e.target.value })} inputMode="decimal" placeholder="e.g. 4.8" className="w-full rounded-lg border border-line bg-panel px-3 py-2 text-[16px] text-ink outline-none focus:border-accent sm:text-[14px]" />
                </label>
                <label className="block">
                  <span className="mb-1 block text-[11.5px] font-semibold text-ink-soft">Offer tag (optional — a small tag on the photo)</span>
                  <input value={add.OfferTag} onChange={(e) => setAdd({ ...add, OfferTag: e.target.value })} maxLength={30} placeholder="e.g. Eid offer" className="w-full rounded-lg border border-line bg-panel px-3 py-2 text-[16px] text-ink outline-none focus:border-accent sm:text-[14px]" />
                </label>
                <label className="block">
                  <span className="mb-1 block text-[11.5px] font-semibold text-ink-soft">Category (optional)</span>
                  <select value={add.Category} onChange={(e) => setAdd({ ...add, Category: e.target.value })} className="w-full rounded-lg border border-line bg-panel px-3 py-2 text-[16px] text-ink outline-none focus:border-accent sm:text-[14px]">
                    <option value="">No category</option>
                    {categories.map((c) => (<option key={c} value={c}>{c}</option>))}
                  </select>
                </label>
                <label className="block">
                  <span className="mb-1 block text-[11.5px] font-semibold text-ink-soft">Starting stock (how many you have)</span>
                  <input value={add.Stock} onChange={(e) => setAdd({ ...add, Stock: e.target.value })} inputMode="numeric" placeholder="e.g. 12" className="w-full rounded-lg border border-line bg-panel px-3 py-2 text-[16px] text-ink outline-none focus:border-accent sm:text-[14px]" />
                </label>
                <label className="block">
                  <span className="mb-1 block text-[11.5px] font-semibold text-ink-soft">Sizes (optional)</span>
                  <input value={add.Size} onChange={(e) => setAdd({ ...add, Size: e.target.value })} placeholder="e.g. M, L, XL" className="w-full rounded-lg border border-line bg-panel px-3 py-2 text-[16px] text-ink outline-none focus:border-accent sm:text-[14px]" />
                </label>
                <label className="block">
                  <span className="mb-1 block text-[11.5px] font-semibold text-ink-soft">Colours (optional)</span>
                  <input value={add.Color} onChange={(e) => setAdd({ ...add, Color: e.target.value })} placeholder="e.g. Red, Green" className="w-full rounded-lg border border-line bg-panel px-3 py-2 text-[16px] text-ink outline-none focus:border-accent sm:text-[14px]" />
                </label>
                <div className="sm:col-span-2">
                  <span className="mb-1 flex items-center justify-between gap-2">
                    <span className="text-[11.5px] font-semibold text-ink-soft">Description (optional — shown on the product page and the order form)</span>
                    <button type="button" onClick={() => suggestFor("add")} disabled={suggesting} className="inline-flex flex-none items-center gap-1.5 rounded-full border border-accent px-3 py-1 text-[12px] font-bold text-accent transition hover:bg-mist disabled:opacity-50">
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d="M12 2l1.9 6.1L20 10l-6.1 1.9L12 18l-1.9-6.1L4 10l6.1-1.9zM19 15l.9 2.6L22.5 18.5l-2.6.9L19 22l-.9-2.6-2.6-.9 2.6-.9z" /></svg>
                      {suggesting ? "Writing…" : "Suggest with AI"}
                    </button>
                  </span>
                  <textarea value={add.Description} onChange={(e) => setAdd({ ...add, Description: e.target.value })} rows={3} maxLength={600} placeholder="A few warm sentences about this product — or tap Suggest with AI and edit the draft" className="w-full rounded-lg border border-line bg-panel px-3 py-2 text-[16px] text-ink outline-none focus:border-accent sm:text-[14px]" />
                </div>
                <div className="sm:col-span-2">
                  <VariantGroupsEditor groups={add.Variants} onChange={(v) => setAdd({ ...add, Variants: v })} />
                </div>
              </div>
              <div className="mt-2.5">
                <span className="mb-1 block text-[11.5px] font-semibold text-ink-soft">Photo (optional)</span>
                <div className="flex items-start gap-2.5">
                  {add.Photo && (
                    <div className="h-11 w-11 flex-none overflow-hidden rounded-lg bg-mist ring-1 ring-line">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={add.Photo} alt="" className="h-full w-full object-cover" />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <input value={add.Photo.startsWith("data:") ? "" : add.Photo} onChange={(e) => setAdd({ ...add, Photo: e.target.value })} placeholder={add.Photo.startsWith("data:") ? "Photo uploaded — it will be saved with the product" : "Paste a photo link (https://…)"} className="w-full rounded-lg border border-line bg-panel px-3 py-2 text-[16px] text-ink outline-none focus:border-accent sm:text-[14px]" />
                    <div className="mt-1.5 flex flex-wrap items-center gap-2">
                      <label htmlFor="add-photo-file" className="cursor-pointer rounded-full border border-line bg-panel px-3 py-1.5 text-[12.5px] font-bold text-ink transition-colors hover:bg-mist">Upload a photo</label>
                      <input id="add-photo-file" type="file" accept="image/*" className="hidden" onChange={async (e) => {
                        const file = e.target.files?.[0];
                        e.target.value = "";
                        if (!file) return;
                        try {
                          const dataUrl = await compressImage(file);
                          setAdd((cur) => ({ ...cur, Photo: dataUrl }));
                        } catch {
                          toast.error("That photo could not be read. Try another one.");
                        }
                      }} />
                      {add.Photo && (
                        <button type="button" onClick={() => setAdd({ ...add, Photo: "" })} className="rounded-full border border-line px-3 py-1.5 text-[12.5px] font-bold text-bad">Remove photo</button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
              <div className="mt-3.5 flex flex-wrap items-center gap-3">
                <button type="button" disabled={busy} onClick={addProduct} className="rounded-lg bg-accent px-4 py-2 text-[13.5px] font-bold text-accent-ink disabled:opacity-50">Add product</button>
                <button type="button" disabled={busy} onClick={() => setAddOpen(false)} className="rounded-lg border border-line px-3.5 py-2 text-[13px] font-bold text-ink-soft disabled:opacity-50">Cancel</button>
              </div>
            </section>
          )}

          {/* Catalogue */}
          <section className="mt-5 overflow-hidden rounded-2xl border border-line bg-panel">
            {products.length === 0 ? (
              <p className="px-4 py-8 text-center text-[14px] leading-relaxed text-ink-soft sm:px-6">
                No products yet. The easiest doors are above — send a photo to gomostha ai, paste your price list, or import from your Page posts.
              </p>
            ) : (
              <div className="divide-y divide-line">
                {products.map((p) => (
                  <div key={p.ID} className="px-4 py-3.5 sm:px-6">
                    <div className="flex items-center gap-3">
                      {p.Photo ? (
                        <img src={p.Photo} alt="" className="h-12 w-12 flex-none rounded-lg object-cover" />
                      ) : (
                        <span className="flex h-12 w-12 flex-none items-center justify-center rounded-lg bg-mist text-[17px] font-extrabold text-navy">{p.Name.charAt(0)}</span>
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-[14.5px] font-bold text-ink">{p.Name}</div>
                        <div className="mt-0.5 truncate text-[12.5px] text-ink-faint">
                          {[p.Size, p.Color].filter(Boolean).join(" · ") || "Standard"}
                          {p.WholesalePrice ? ` · Wholesale ${tk(p.WholesalePrice)}` : ""}
                        </div>
                      </div>
                      <div className="flex-none text-right">
                        <div className="tnum text-[15px] font-extrabold text-navy-deep">{tk(p.Price)}</div>
                        {p.OldPrice && p.OldPrice > p.Price ? <div className="tnum text-[12px] text-ink-faint line-through">{tk(p.OldPrice)}</div> : null}
                      </div>
                    </div>
                    <div className="mt-2.5 flex items-center gap-2 pl-[60px]">
                      {stockChip(p)}
                      <div className="ml-auto flex flex-none items-center gap-1">
                        <button type="button" aria-label="Take one from stock" disabled={busy || p.Stock <= 0} onClick={() => stepStock(p, -1)} className="flex h-8 w-8 items-center justify-center rounded-full border border-line text-[16px] font-bold text-ink-soft disabled:opacity-40">−</button>
                        <span className="tnum w-8 text-center text-[15px] font-extrabold text-ink">{p.Stock}</span>
                        <button type="button" aria-label="Add one to stock" disabled={busy} onClick={() => stepStock(p, 1)} className="flex h-8 w-8 items-center justify-center rounded-full border border-line text-[16px] font-bold text-ink-soft disabled:opacity-40">+</button>
                      </div>
                      <button type="button" onClick={() => openEditor(p)} className="flex-none rounded-full border border-line px-3 py-1.5 text-[12.5px] font-semibold text-ink-soft transition-colors hover:text-ink">
                        {openId === p.ID ? "Close" : "Manage"}
                      </button>
                    </div>

                    {openId === p.ID && edit && (
                      <div className="mt-3 rounded-xl bg-mist p-3.5">
                        <div className="grid gap-2 sm:grid-cols-2">
                          <label className="block">
                            <span className="mb-1 block text-[11.5px] font-semibold text-ink-soft">Name</span>
                            <input value={edit.Name} onChange={(e) => setEdit({ ...edit, Name: e.target.value })} className="w-full rounded-lg border border-line bg-panel px-3 py-2 text-[16px] text-ink outline-none focus:border-accent sm:text-[14px]" />
                          </label>
                          <label className="block">
                            <span className="mb-1 block text-[11.5px] font-semibold text-ink-soft">Price (৳)</span>
                            <input value={edit.Price} onChange={(e) => setEdit({ ...edit, Price: e.target.value })} inputMode="numeric" className="w-full rounded-lg border border-line bg-panel px-3 py-2 text-[16px] text-ink outline-none focus:border-accent sm:text-[14px]" />
                          </label>
                          <label className="block">
                            <span className="mb-1 block text-[11.5px] font-semibold text-ink-soft">Old price (৳, optional)</span>
                            <input value={edit.OldPrice} onChange={(e) => setEdit({ ...edit, OldPrice: e.target.value })} inputMode="numeric" className="w-full rounded-lg border border-line bg-panel px-3 py-2 text-[16px] text-ink outline-none focus:border-accent sm:text-[14px]" />
                          </label>
                          <label className="block">
                            <span className="mb-1 block text-[11.5px] font-semibold text-ink-soft">Sizes</span>
                            <input value={edit.Size} onChange={(e) => setEdit({ ...edit, Size: e.target.value })} className="w-full rounded-lg border border-line bg-panel px-3 py-2 text-[16px] text-ink outline-none focus:border-accent sm:text-[14px]" />
                          </label>
                          <label className="block">
                            <span className="mb-1 block text-[11.5px] font-semibold text-ink-soft">Colours</span>
                            <input value={edit.Color} onChange={(e) => setEdit({ ...edit, Color: e.target.value })} className="w-full rounded-lg border border-line bg-panel px-3 py-2 text-[16px] text-ink outline-none focus:border-accent sm:text-[14px]" />
                          </label>
                          <label className="block">
                            <span className="mb-1 block text-[11.5px] font-semibold text-ink-soft">Stock — set the counted number</span>
                            <input value={edit.setTo} onChange={(e) => setEdit({ ...edit, setTo: e.target.value })} inputMode="numeric" className="w-full rounded-lg border border-line bg-panel px-3 py-2 text-[16px] text-ink outline-none focus:border-accent sm:text-[14px]" />
                          </label>
                        </div>
                        <label className="mt-2 block">
                          <span className="mb-1 block text-[11.5px] font-semibold text-ink-soft">Why is stock changing? (optional — written in the log)</span>
                          <input value={edit.note} onChange={(e) => setEdit({ ...edit, note: e.target.value })} placeholder="e.g. New stock from supplier, 2 damaged" className="w-full rounded-lg border border-line bg-panel px-3 py-2 text-[16px] text-ink outline-none focus:border-accent sm:text-[14px]" />
                        </label>
                        <div className="mt-2.5">
                          <span className="mb-1 flex items-center justify-between gap-2">
                            <span className="text-[11.5px] font-semibold text-ink-soft">Description (optional — shown on the product page and the order form)</span>
                            <button type="button" onClick={() => suggestFor("edit")} disabled={suggesting} className="inline-flex flex-none items-center gap-1.5 rounded-full border border-accent px-3 py-1 text-[12px] font-bold text-accent transition hover:bg-mist disabled:opacity-50">
                              <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d="M12 2l1.9 6.1L20 10l-6.1 1.9L12 18l-1.9-6.1L4 10l6.1-1.9zM19 15l.9 2.6L22.5 18.5l-2.6.9L19 22l-.9-2.6-2.6-.9 2.6-.9z" /></svg>
                              {suggesting ? "Writing…" : "Suggest with AI"}
                            </button>
                          </span>
                          <textarea value={edit.Description} onChange={(e) => setEdit({ ...edit, Description: e.target.value })} rows={3} maxLength={600} placeholder="A few warm sentences about this product — or tap Suggest with AI and edit the draft" className="w-full rounded-lg border border-line bg-panel px-3 py-2 text-[16px] text-ink outline-none focus:border-accent sm:text-[14px]" />
                        </div>
                        <div className="mt-2.5">
                          <VariantGroupsEditor groups={edit.Variants} onChange={(v) => setEdit({ ...edit, Variants: v })} />
                        </div>
                        <div className="mt-2.5">
                          <span className="mb-1 block text-[11.5px] font-semibold text-ink-soft">Product photo</span>
                          <div className="flex items-start gap-2.5">
                            <div className="flex h-14 w-14 flex-none items-center justify-center overflow-hidden rounded-lg bg-panel ring-1 ring-line">
                              {edit.Photo ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img src={edit.Photo} alt="" className="h-full w-full object-cover" />
                              ) : (
                                <span className="text-[20px] font-black text-line">{(edit.Name || p.Name).charAt(0).toUpperCase()}</span>
                              )}
                            </div>
                            <div className="min-w-0 flex-1">
                              <input value={edit.Photo.startsWith("data:") ? "" : edit.Photo} onChange={(e) => setEdit({ ...edit, Photo: e.target.value })} placeholder={edit.Photo.startsWith("data:") ? "Photo uploaded — paste a link to replace it" : "Paste a photo link (https://…)"} className="w-full rounded-lg border border-line bg-panel px-3 py-2 text-[16px] text-ink outline-none focus:border-accent sm:text-[14px]" />
                              <div className="mt-1.5 flex flex-wrap items-center gap-2">
                                <label htmlFor="edit-photo-file" className="cursor-pointer rounded-full border border-line bg-panel px-3 py-1.5 text-[12.5px] font-bold text-ink transition-colors hover:bg-mist">Upload a photo</label>
                                <input id="edit-photo-file" type="file" accept="image/*" className="hidden" onChange={async (e) => {
                                  const file = e.target.files?.[0];
                                  e.target.value = "";
                                  if (!file) return;
                                  try {
                                    const dataUrl = await compressImage(file);
                                    setEdit((cur) => (cur ? { ...cur, Photo: dataUrl } : cur));
                                    toast.success("Photo ready — Save changes to keep it.");
                                  } catch {
                                    toast.error("That photo could not be read. Try another one.");
                                  }
                                }} />
                                {edit.Photo && (
                                  <button type="button" onClick={() => setEdit({ ...edit, Photo: "" })} className="rounded-full border border-line px-3 py-1.5 text-[12.5px] font-bold text-bad">Remove photo</button>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                        <div className="mt-2.5 grid gap-2.5 sm:grid-cols-2">
                          <label className="block">
                            <span className="mb-1 block text-[11.5px] font-semibold text-ink-soft">Rating (0–5 — stars on the shop card)</span>
                            <input value={edit.Rating} onChange={(e) => setEdit({ ...edit, Rating: e.target.value })} inputMode="decimal" placeholder="e.g. 4.8" className="w-full rounded-lg border border-line bg-panel px-3 py-2 text-[16px] text-ink outline-none focus:border-accent sm:text-[14px]" />
                          </label>
                          <label className="block">
                            <span className="mb-1 block text-[11.5px] font-semibold text-ink-soft">Offer tag (on the photo, e.g. Eid offer)</span>
                            <input value={edit.OfferTag} onChange={(e) => setEdit({ ...edit, OfferTag: e.target.value })} maxLength={30} placeholder="e.g. Free delivery" className="w-full rounded-lg border border-line bg-panel px-3 py-2 text-[16px] text-ink outline-none focus:border-accent sm:text-[14px]" />
                          </label>
                        </div>
                        <div className="mt-2.5">
                          <label className="block">
                            <span className="mb-1 block text-[11.5px] font-semibold text-ink-soft">Category</span>
                            <select value={edit.Category} onChange={(e) => setEdit({ ...edit, Category: e.target.value })} className="w-full rounded-lg border border-line bg-panel px-3 py-2 text-[16px] text-ink outline-none focus:border-accent sm:text-[14px]">
                              <option value="">No category</option>
                              {categories.map((c) => (<option key={c} value={c}>{c}</option>))}
                            </select>
                          </label>
                        </div>
                        <div className="mt-2.5">
                          <span className="mb-1 block text-[11.5px] font-semibold text-ink-soft">Card background on the shop (this product only)</span>
                          <div className="flex flex-wrap items-center gap-1.5">
                            {CARD_BG_OPTIONS.map((o) => {
                              const on = edit.CardBg === o.key;
                              return (
                                <button key={o.key} type="button" aria-pressed={on} title={o.key === "default" ? "Use the shop-wide colour" : o.name} onClick={() => setEdit({ ...edit, CardBg: o.key })}
                                  className="flex h-8 items-center justify-center gap-1 rounded-full border border-line px-2 text-[10.5px] font-bold text-ink-soft transition hover:scale-105"
                                  style={{ background: o.hex || "var(--panel)", boxShadow: on ? "0 0 0 2px var(--mist), 0 0 0 4px var(--accent)" : undefined, minWidth: o.key === "default" ? undefined : 32 }}>
                                  {o.key === "default" ? "Shop default" : ""}
                                </button>
                              );
                            })}
                            <span className="ml-1 text-[12px] font-semibold text-ink-soft">{edit.CardBg === "default" ? "Shop default" : CARD_BG_OPTIONS.find((o) => o.key === edit.CardBg)?.name}</span>
                          </div>
                        </div>
                        <div className="mt-3 flex flex-wrap items-center gap-3">
                          <button type="button" disabled={busy} onClick={() => saveEditor(p)} className="rounded-lg bg-accent px-4 py-2 text-[13.5px] font-bold text-accent-ink disabled:opacity-50">Save changes</button>
                          {delConfirm ? (
                            <span className="ml-auto flex flex-wrap items-center gap-2">
                              <span className="text-[12.5px] font-semibold text-bad">Delete {p.Name} forever?</span>
                              <button type="button" disabled={busy} onClick={() => deleteProduct(p)} className="rounded-lg bg-bad px-3.5 py-2 text-[13px] font-bold text-white disabled:opacity-50">Yes, delete</button>
                              <button type="button" disabled={busy} onClick={() => setDelConfirm(false)} className="rounded-lg border border-line px-3.5 py-2 text-[13px] font-bold text-ink-soft disabled:opacity-50">Keep it</button>
                            </span>
                          ) : (
                            <button type="button" disabled={busy} onClick={() => setDelConfirm(true)} className="ml-auto text-[13px] font-bold text-bad hover:underline disabled:opacity-50">Delete product</button>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Movement log */}
          <section className="mt-5 overflow-hidden rounded-2xl border border-line bg-panel">
            <h2 className="border-b border-line px-4 py-3 text-[14px] font-extrabold text-navy-deep sm:px-6">Stock history</h2>
            {moves.length === 0 ? (
              <p className="px-4 py-5 text-[13.5px] text-ink-soft sm:px-6">No stock movements yet. Sales, restores and your adjustments will be written here, one line each.</p>
            ) : (
              <div className="divide-y divide-line">
                {moves.map((m) => (
                  <div key={m.id} className="flex items-baseline gap-3 px-4 py-2.5 sm:px-6">
                    <span className={`tnum w-10 flex-none text-[14px] font-extrabold ${m.delta > 0 ? "text-good" : "text-bad"}`}>{m.delta > 0 ? `+${m.delta}` : m.delta}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13.5px] font-semibold text-ink">{m.productName}</span>
                      <span className="block text-[12px] text-ink-faint">
                        {REASON_LABEL[m.reason]}{m.orderId ? ` · ${m.orderId}` : ""}{m.note ? ` · ${m.note}` : ""} · {timeLabel(m.ts)}
                      </span>
                    </span>
                    <span className="tnum flex-none text-[12.5px] text-ink-faint">now {m.after}</span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
