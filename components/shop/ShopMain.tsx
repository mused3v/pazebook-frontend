"use client";

/**
 * The public shop for one Page — the link the owner shares.
 * Retail: product-first cards (photo hero, price with anchor, one
 * honest stock cue, one strong order button) and a COD checkout that
 * lands in the owner's Orders as "Unconfirmed".
 * Wholesale: the same products behind the owner's invitation code —
 * prices arrive from the server only after the code unlocks.
 */
import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import { ApiError } from "@/api-service/interceptor";
import {
  fetchShop,
  placeShopOrder,
  unlockWholesale,
  type PProduct,
  type PShopInfo,
  type PWholesaleTerms,
} from "@/api-service/api-service";

const bdt = (n: number) => `৳${Math.round(n).toLocaleString("en-IN")}`;

function stockCue(p: PProduct): { text: string; out: boolean } {
  if (p.Stock <= 0) return { text: "Out of stock", out: true };
  if (p.Stock <= 5) return { text: `Only ${p.Stock} left`, out: false };
  return { text: "In stock", out: false };
}

function PhotoHero({ p, label }: { p: PProduct; label?: string }) {
  if (p.Photo) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={p.Photo} alt={p.Name} className="h-52 w-full object-cover" loading="lazy" />;
  }
  return (
    <div className="flex h-52 w-full items-center justify-center bg-mist">
      <span className="text-[64px] font-black tracking-tight text-line">{p.Name.charAt(0).toUpperCase()}</span>
      {label && <span className="sr-only">{label}</span>}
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

  const deliveryFor = useMemo(() => {
    if (!shop || !draft) return 0;
    const unit = draft.wholesale ? draft.product.WholesalePrice || 0 : draft.product.Price;
    const sub = unit * draft.qty;
    if (shop.freeDeliveryAbove > 0 && sub >= shop.freeDeliveryAbove) return 0;
    return form.area === "outside" ? shop.deliveryOutside : shop.deliveryInside;
  }, [shop, draft, form.area]);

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

  return (
    <div className="mx-auto max-w-[1100px] px-4 py-10 sm:px-6">
      {/* Shop head */}
      <header>
        <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-faint">Shop</p>
        <h1 className="mt-1 text-[32px] font-black leading-tight tracking-[-0.02em] text-navy-deep">{shop.name}</h1>
        {shop.description && <p className="mt-1.5 max-w-[62ch] text-[15px] leading-relaxed text-ink-soft">{shop.description}</p>}
        <dl className="mt-5 flex flex-wrap gap-x-8 gap-y-2 border-y border-line py-3.5 text-[13.5px]">
          <div className="flex gap-2"><dt className="text-ink-faint">Inside Dhaka</dt><dd className="font-semibold text-ink">{bdt(shop.deliveryInside)}{shop.deliveryEtaInside ? ` · ${shop.deliveryEtaInside}` : ""}</dd></div>
          <div className="flex gap-2"><dt className="text-ink-faint">Outside Dhaka</dt><dd className="font-semibold text-ink">{bdt(shop.deliveryOutside)}{shop.deliveryEtaOutside ? ` · ${shop.deliveryEtaOutside}` : ""}</dd></div>
          {shop.freeDeliveryAbove > 0 && (
            <div className="flex gap-2"><dt className="text-ink-faint">Free delivery</dt><dd className="font-semibold text-good">orders over {bdt(shop.freeDeliveryAbove)}</dd></div>
          )}
          <div className="flex gap-2"><dt className="text-ink-faint">Payment</dt><dd className="font-semibold text-ink">Cash on delivery</dd></div>
        </dl>
      </header>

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

      {/* Order success */}
      {done && (
        <div className="mt-6 rounded-[14px] border border-good bg-panel px-5 py-4">
          <p className="text-[15.5px] font-bold text-ink">Order received — {done.orderId}</p>
          <p className="mt-1 text-[14px] text-ink-soft">
            Total {bdt(done.total)}, cash on delivery. The shop will confirm your order shortly — keep your phone nearby.
          </p>
          <button onClick={() => setDone(null)} className="mt-2 text-[13.5px] font-bold text-accent">Continue shopping</button>
        </div>
      )}

      {/* Checkout panel */}
      {draft && (
        <section className="mt-6 rounded-[14px] border border-line bg-panel px-5 py-5" aria-label="Checkout">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-[17px] font-extrabold text-navy-deep">{draft.product.Name}</h2>
              <p className="mt-0.5 text-[13.5px] text-ink-soft">
                {draft.wholesale ? <>Wholesale {bdt(draft.product.WholesalePrice || 0)} / piece · min {draft.product.MOQ || 1}</> : <>{bdt(draft.product.Price)} / piece</>}
                {draft.product.Size ? ` · ${draft.product.Size}` : ""}{draft.product.Color ? ` · ${draft.product.Color}` : ""}
              </p>
            </div>
            <button onClick={() => setDraft(null)} className="text-[13px] font-bold text-ink-soft hover:text-ink">Close</button>
          </div>
          <div className="mt-4 grid gap-4 md:grid-cols-[1fr_300px]">
            <div className="grid gap-3">
              <div className="grid gap-3 sm:grid-cols-2">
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
            <div className="rounded-[10px] bg-mist px-4 py-4 text-[14px]">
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
                <div className="flex justify-between border-t border-line pt-2 text-[15px]"><dt className="font-bold text-ink">Pay on delivery</dt><dd className="tnum font-black text-ink">{bdt((draft.wholesale ? draft.product.WholesalePrice || 0 : draft.product.Price) * draft.qty + deliveryFor)}</dd></div>
              </dl>
              <button onClick={onPlace} disabled={placing || !form.name.trim() || !form.phone.trim() || !form.address.trim()} className="mt-4 w-full rounded-[10px] bg-accent px-5 py-3 text-[15px] font-bold text-accent-ink hover:opacity-90 disabled:opacity-50">
                {placing ? "Placing…" : "Place order — cash on delivery"}
              </button>
              <p className="mt-2 text-center text-[12.5px] text-ink-faint">No advance payment. The shop confirms before shipping.</p>
            </div>
          </div>
        </section>
      )}

      {/* RETAIL grid */}
      {mode === "retail" && (
        <section className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3" aria-label="Products">
          {products.length === 0 && <p className="text-[15px] text-ink-soft">No products yet — the shop is still stocking its shelves.</p>}
          {products.map((p) => {
            const cue = stockCue(p);
            const saving = p.OldPrice && p.OldPrice > p.Price ? p.OldPrice - p.Price : 0;
            return (
              <article key={p.ID} className="overflow-hidden rounded-[14px] border border-line bg-panel">
                <PhotoHero p={p} />
                <div className="px-4 py-4">
                  <h2 className="text-[16px] font-bold leading-snug text-ink">{p.Name}</h2>
                  <p className="mt-0.5 text-[12.5px] text-ink-faint">{[p.Size, p.Color].filter(Boolean).join(" · ")}</p>
                  <p className="mt-2.5 flex flex-wrap items-baseline gap-x-2">
                    <span className="tnum text-[22px] font-black text-navy-deep">{bdt(p.Price)}</span>
                    {p.OldPrice && p.OldPrice > p.Price && <span className="tnum text-[14px] font-medium text-ink-faint line-through">{bdt(p.OldPrice)}</span>}
                    {saving > 0 && <span className="rounded-full bg-mist px-2 py-0.5 text-[11.5px] font-bold text-good">Save {bdt(saving)}</span>}
                  </p>
                  <p className={`mt-1 text-[12.5px] font-semibold ${cue.out ? "text-bad" : p.Stock <= 5 ? "text-warn" : "text-good"}`}>{cue.text}</p>
                  <button disabled={cue.out} onClick={() => setDraft({ product: p, wholesale: false, qty: 1 })} className="mt-3.5 w-full rounded-[10px] bg-accent px-5 py-2.5 text-[14.5px] font-bold text-accent-ink hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40">
                    {cue.out ? "Out of stock" : "Order now"}
                  </button>
                </div>
              </article>
            );
          })}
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
                <button onClick={onUnlock} disabled={unlocking || !code.trim()} className="shrink-0 rounded-[10px] bg-accent px-5 py-2.5 text-[14.5px] font-bold text-accent-ink hover:opacity-90 disabled:opacity-50">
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
                    <article key={p.ID} className="overflow-hidden rounded-[14px] border border-line bg-panel">
                      <PhotoHero p={p} />
                      <div className="px-4 py-4">
                        <h2 className="text-[16px] font-bold leading-snug text-ink">{p.Name}</h2>
                        <p className="mt-2.5 flex flex-wrap items-baseline gap-x-2">
                          <span className="tnum text-[22px] font-black text-navy-deep">{bdt(p.WholesalePrice || 0)}</span>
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
                        <p className={`mt-2 text-[12.5px] font-semibold ${cue.out ? "text-bad" : p.Stock <= 5 ? "text-warn" : "text-good"}`}>{cue.text}</p>
                        <button disabled={cue.out} onClick={() => setDraft({ product: p, wholesale: true, qty: Math.max(1, p.MOQ || 1) })} className="mt-3.5 w-full rounded-[10px] bg-accent px-5 py-2.5 text-[14.5px] font-bold text-accent-ink hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40">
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

      <footer className="mt-12 border-t border-line pt-4 text-[12.5px] text-ink-faint">
        {shop.name} · Cash on delivery · Powered by Gomostha
      </footer>
    </div>
  );
}
