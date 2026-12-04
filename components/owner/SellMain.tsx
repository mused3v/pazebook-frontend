"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import {
  createPosSale, fetchPages,
  type POrder, type PPage, type PProduct,
} from "@/api-service/api-service";
import { ApiError, clearSession } from "@/api-service/interceptor";
import OwnerNav from "./OwnerNav";

/* POS — the Sell screen (Phase B, 2026-12-02). Tap products into a
   basket, name the customer if you know them, take cash / bKash / mark
   it due, done. The server prices the basket from the catalogue and
   takes the stock; the sale lands in Orders like every other door and
   the invoice prints from the same sheet. */

const tk = (n: number) => `৳${Math.round(n).toLocaleString("en-IN")}`;

type Line = { product: PProduct; qty: number };

export default function SellMain() {
  const [pages, setPages] = useState<PPage[]>([]);
  const [page, setPage] = useState<PPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [basket, setBasket] = useState<Line[]>([]);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [discount, setDiscount] = useState("");
  const [delivery, setDelivery] = useState("");
  const [pay, setPay] = useState<"cash" | "bkash" | "due">("cash");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<POrder | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const list = await fetchPages();
        setPages(list);
        if (list.length) setPage(list[0]);
      } catch (err) {
        if (err instanceof ApiError && err.status === 401) {
          clearSession();
          window.location.href = "/owner/login?next=/owner/pos";
          return;
        }
        toast.error("Could not load your pages. Please refresh.");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const products = useMemo(() => {
    const all = page?.products ?? [];
    const q = query.trim().toLowerCase();
    return q ? all.filter((p) => p.Name.toLowerCase().includes(q)) : all;
  }, [page, query]);

  const subtotal = basket.reduce((a, l) => a + l.product.Price * l.qty, 0);
  const discountN = Math.min(subtotal, Math.max(0, Math.round(Number(discount) || 0)));
  const deliveryN = Math.max(0, Math.round(Number(delivery) || 0));
  const total = subtotal - discountN + deliveryN;

  function addToBasket(p: PProduct) {
    setBasket((b) => {
      const found = b.find((l) => l.product.ID === p.ID);
      if (found) return b.map((l) => (l.product.ID === p.ID ? { ...l, qty: Math.min(999, l.qty + 1) } : l));
      return [...b, { product: p, qty: 1 }];
    });
  }

  function setQty(id: string, qty: number) {
    setBasket((b) => (qty <= 0 ? b.filter((l) => l.product.ID !== id) : b.map((l) => (l.product.ID === id ? { ...l, qty: Math.min(999, qty) } : l))));
  }

  async function completeSale() {
    if (!page || busy) return;
    if (!basket.length) { toast.error("Add at least one product to the basket."); return; }
    setBusy(true);
    try {
      const order = await createPosSale(page.id, {
        items: basket.map((l) => ({ productId: l.product.ID, qty: l.qty })),
        name: name.trim() || undefined,
        phone: phone.trim() || undefined,
        discount: discountN || undefined,
        deliveryCharge: deliveryN || undefined,
        paymentMethod: pay,
      });
      setDone(order);
      /* Stock moved on the server — mirror it locally so the grid is honest. */
      if (order.itemsTaken) {
        const taken = new Map(order.itemsTaken.map((t) => [t.productId, t.taken]));
        setPage((pg) => (pg ? { ...pg, products: pg.products.map((p) => (taken.has(p.ID) ? { ...p, Stock: Math.max(0, p.Stock - (taken.get(p.ID) || 0)) } : p)) } : pg));
      }
      setBasket([]);
      setName(""); setPhone(""); setDiscount(""); setDelivery(""); setPay("cash");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "The sale could not be saved. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 pb-28 sm:pb-16">
      <header className="pb-4 pt-6">
        <h1 className="text-[22px] font-extrabold tracking-tight text-navy-deep">Sell — point of sale</h1>
        <p className="mt-1 text-[14px] text-ink-soft">For the counter and phone orders. Stock updates itself, the sale lands in Orders.</p>
      </header>
      <OwnerNav />

      {pages.length > 1 && (
        <div className="no-scrollbar -mx-4 mb-4 flex gap-1.5 overflow-x-auto px-4">
          {pages.map((p) => (
            <button key={p.id} type="button" onClick={() => { setPage(p); setBasket([]); setDone(null); }} className={`flex-none whitespace-nowrap rounded-full border px-3.5 py-1.5 text-[13px] font-semibold ${page?.id === p.id ? "border-accent bg-accent/10 text-navy-deep" : "border-line bg-panel text-ink-soft"}`}>
              {p.name}
            </button>
          ))}
        </div>
      )}

      {loading ? (
        <p className="py-10 text-center text-[14px] text-ink-faint">Loading…</p>
      ) : !page ? (
        <p className="py-10 text-center text-[14px] text-ink-faint">No Page yet — apply or add a Page first.</p>
      ) : page.subscription && !page.subscription.active ? (
        <section className="rounded-2xl border border-bad bg-panel px-4 py-8 text-center sm:px-6">
          <h2 className="text-[18px] font-extrabold text-bad">Selling is paused</h2>
          <p className="mx-auto mt-1.5 max-w-[52ch] text-[14px] leading-relaxed text-ink-soft">
            The subscription for {page.name} has ended, so manual selling is off. Your products, orders and
            customers are all still here to see. Renew — message us at{" "}
            <span className="font-semibold text-ink">info@gomostha.com</span> — and selling switches back on.
          </p>
        </section>
      ) : done ? (
        <section className="rounded-2xl border border-line bg-panel px-4 py-8 text-center sm:px-6">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-good/10 text-[22px] font-extrabold text-good">✓</div>
          <h2 className="mt-3 text-[18px] font-extrabold text-navy-deep">Sale complete — {done.orderId}</h2>
          <p className="tnum mt-1 text-[15px] text-ink-soft">
            Total {tk(done.total)}{done.paid ? ` · paid by ${done.paymentMethod === "bkash" ? "bKash" : "cash"}` : " · payment due"}
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <Link href={`/owner/invoice?page=${encodeURIComponent(page.id)}&order=${encodeURIComponent(done.orderId)}`} className="rounded-[10px] bg-accent px-5 py-2.5 text-[14px] font-bold text-accent-ink">Print invoice</Link>
            <button type="button" onClick={() => setDone(null)} className="rounded-[10px] border border-line px-5 py-2.5 text-[14px] font-bold text-ink">New sale</button>
            <Link href="/owner/orders" className="rounded-[10px] border border-line px-5 py-2.5 text-[14px] font-bold text-ink">See it in Orders</Link>
          </div>
        </section>
      ) : (
        <div className="grid gap-5 [&>*]:min-w-0 lg:grid-cols-[1fr_380px]">
          {/* Product grid */}
          <section>
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search products…"
              className="w-full rounded-full border border-line bg-panel px-4 py-2.5 text-[16px] text-ink outline-none focus:border-accent sm:text-[14px]"
            />
            {products.length === 0 ? (
              <p className="py-10 text-center text-[14px] text-ink-soft">
                {page.products.length === 0 ? "No products yet — add some first (photo in Chat is fastest)." : "No product matches that search."}
              </p>
            ) : (
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                {products.map((p) => {
                  const out = p.Stock <= 0;
                  return (
                    <button
                      key={p.ID}
                      type="button"
                      disabled={out}
                      onClick={() => addToBasket(p)}
                      className="overflow-hidden rounded-2xl border border-line bg-panel text-left transition-colors hover:border-accent disabled:opacity-50"
                    >
                      {p.Photo ? (
                        <img src={p.Photo} alt="" className="h-24 w-full object-cover" />
                      ) : (
                        <span className="flex h-24 w-full items-center justify-center bg-mist text-[26px] font-extrabold text-navy">{p.Name.charAt(0)}</span>
                      )}
                      <span className="block px-3 py-2.5">
                        <span className="block truncate text-[13.5px] font-bold text-ink">{p.Name}</span>
                        <span className="mt-0.5 flex items-baseline justify-between">
                          <span className="tnum text-[14px] font-extrabold text-navy-deep">{tk(p.Price)}</span>
                          <span className={`text-[11.5px] font-semibold ${out ? "text-bad" : p.Stock <= 5 ? "text-warn" : "text-ink-faint"}`}>{out ? "Out of stock" : `${p.Stock} in stock`}</span>
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          {/* Basket */}
          <section className="h-fit rounded-2xl border border-line bg-panel lg:sticky lg:top-4">
            <h2 className="border-b border-line px-4 py-3 text-[14px] font-extrabold text-navy-deep sm:px-5">Basket</h2>
            {basket.length === 0 ? (
              <p className="px-4 py-6 text-[13.5px] leading-relaxed text-ink-soft sm:px-5">Tap products to add them here. Nothing is sold until you tap Complete sale.</p>
            ) : (
              <div className="divide-y divide-line">
                {basket.map((l) => (
                  <div key={l.product.ID} className="flex min-w-0 items-center gap-2 px-4 py-2.5 sm:px-5">
                    <div className="min-w-0 flex-1 overflow-hidden">
                      <div className="truncate text-[13.5px] font-semibold text-ink">{l.product.Name}</div>
                      <div className="tnum text-[12px] text-ink-faint">{tk(l.product.Price)} each</div>
                    </div>
                    <div className="flex flex-none items-center gap-1">
                      <button type="button" aria-label="One less" onClick={() => setQty(l.product.ID, l.qty - 1)} className="flex h-7 w-7 items-center justify-center rounded-full border border-line text-[15px] font-bold text-ink-soft">−</button>
                      <span className="tnum w-7 text-center text-[14px] font-extrabold text-ink">{l.qty}</span>
                      <button type="button" aria-label="One more" onClick={() => setQty(l.product.ID, l.qty + 1)} className="flex h-7 w-7 items-center justify-center rounded-full border border-line text-[15px] font-bold text-ink-soft">+</button>
                    </div>
                    <div className="tnum w-16 flex-none text-right text-[13.5px] font-bold text-ink">{tk(l.product.Price * l.qty)}</div>
                  </div>
                ))}
              </div>
            )}

            <div className="space-y-2 border-t border-line px-4 py-3.5 sm:px-5">
              <div className="grid grid-cols-2 gap-2">
                <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Customer name (optional)" className="min-w-0 rounded-lg border border-line bg-background px-3 py-2 text-[16px] text-ink outline-none focus:border-accent sm:text-[13.5px]" />
                <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Phone (optional)" inputMode="tel" className="min-w-0 rounded-lg border border-line bg-background px-3 py-2 text-[16px] text-ink outline-none focus:border-accent sm:text-[13.5px]" />
                <input value={discount} onChange={(e) => setDiscount(e.target.value)} placeholder="Discount ৳ (optional)" inputMode="numeric" className="min-w-0 rounded-lg border border-line bg-background px-3 py-2 text-[16px] text-ink outline-none focus:border-accent sm:text-[13.5px]" />
                <input value={delivery} onChange={(e) => setDelivery(e.target.value)} placeholder="Delivery ৳ (optional)" inputMode="numeric" className="min-w-0 rounded-lg border border-line bg-background px-3 py-2 text-[16px] text-ink outline-none focus:border-accent sm:text-[13.5px]" />
              </div>
              <div className="flex rounded-full border border-line p-1" role="group" aria-label="Payment">
                {(["cash", "bkash", "due"] as const).map((m) => (
                  <button key={m} type="button" onClick={() => setPay(m)} className={`flex-1 rounded-full py-1.5 text-[13px] font-bold ${pay === m ? "bg-accent text-accent-ink" : "text-ink-soft"}`}>
                    {m === "cash" ? "Cash" : m === "bkash" ? "bKash" : "Due"}
                  </button>
                ))}
              </div>
              <div className="space-y-1 pt-1 text-[13.5px] text-ink-soft">
                <div className="flex justify-between"><span>Subtotal</span><span className="tnum">{tk(subtotal)}</span></div>
                {discountN > 0 && <div className="flex justify-between"><span>Discount</span><span className="tnum">−{tk(discountN)}</span></div>}
                {deliveryN > 0 && <div className="flex justify-between"><span>Delivery</span><span className="tnum">{tk(deliveryN)}</span></div>}
                <div className="flex justify-between border-t border-line pt-1.5 text-[15px] font-extrabold text-navy-deep"><span>Total</span><span className="tnum">{tk(total)}</span></div>
              </div>
              <button type="button" disabled={busy || !basket.length} onClick={completeSale} className="w-full rounded-[10px] bg-accent py-3 text-[15px] font-bold text-accent-ink disabled:opacity-50">
                {busy ? "Saving…" : "Complete sale"}
              </button>
              <p className="text-center text-[12px] text-ink-faint">With a phone number, this buyer appears in your Customers.</p>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
