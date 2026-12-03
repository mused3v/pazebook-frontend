"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import {
  ORDER_STATUSES,
  addOrderNote,
  bookCourier,
  createManualOrder,
  fetchOrders,
  fetchPages,
  trackOrder,
  updateOrderStatus,
  type POrder,
  type PPage,
} from "@/api-service/api-service";
import { ApiError, clearSession } from "@/api-service/interceptor";
import OwnerNav from "./OwnerNav";

const bdt = (n: number) => `BDT ${Math.round(n || 0).toLocaleString("en-US")}`;
const inputCls = "w-full rounded-[10px] border border-line bg-panel px-3.5 py-2.5 text-[16px] text-ink sm:text-[14.5px] outline-none placeholder:text-ink-faint focus:border-accent";
const labelCls = "mb-1.5 block text-[12.5px] font-semibold text-ink-soft";

function fmtDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleString("en-GB", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Dhaka" });
}

const SOURCE_LABEL: Record<string, string> = { agent: "Agent", manual: "Direct sale", shop: "Shop", pos: "POS" };
const NEXT_ACTIONS: Record<string, { label: string; to: string }[]> = {
  Unconfirmed: [
    { label: "Confirm order", to: "Confirmed" },
    { label: "Cancel", to: "Cancelled" },
  ],
  Confirmed: [
    { label: "Mark shipped", to: "Shipped" },
    { label: "Cancel", to: "Cancelled" },
  ],
  Shipped: [
    { label: "Mark delivered", to: "Delivered" },
    { label: "Mark returned", to: "Returned" },
  ],
  Delivered: [],
  Cancelled: [],
  Returned: [],
};

export default function OrdersMain() {
  const [pages, setPages] = useState<PPage[]>([]);
  const [page, setPage] = useState<PPage | null>(null);
  const [orders, setOrders] = useState<POrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>("All");
  const [query, setQuery] = useState("");
  const [openId, setOpenId] = useState<string>("");
  const [noteDraft, setNoteDraft] = useState("");
  const [busyOrder, setBusyOrder] = useState("");
  const [showSale, setShowSale] = useState(false);

  /* Direct-sale form */
  const [sale, setSale] = useState({ name: "", phone: "", address: "", productId: "", size: "", color: "", qty: "1", area: "inside" as "inside" | "outside", deliveryCharge: "", paid: false, note: "" });
  const [saleBusy, setSaleBusy] = useState(false);
  const [saleErrors, setSaleErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    (async () => {
      try {
        const list = await fetchPages();
        setPages(list);
        if (list.length) setPage(list[0]);
      } catch (err) {
        if (err instanceof ApiError && err.status === 401) {
          clearSession();
          window.location.href = "/owner/login?next=/owner/orders";
          return;
        }
        toast.error("Could not load your pages. Please refresh.");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  useEffect(() => {
    if (!page) return;
    let alive = true;
    (async () => {
      const o = await fetchOrders(page.id);
      if (alive) setOrders([...o].reverse());
    })();
    return () => {
      alive = false;
    };
  }, [page?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const counts = useMemo(() => {
    const m: Record<string, number> = { All: orders.length };
    for (const o of orders) m[o.status] = (m[o.status] || 0) + 1;
    return m;
  }, [orders]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return orders.filter((o) => {
      if (filter !== "All" && o.status !== filter) return false;
      if (!q) return true;
      return o.orderId.toLowerCase().includes(q) || o.name.toLowerCase().includes(q) || o.phone.includes(q);
    });
  }, [orders, filter, query]);

  const productOf = (o: POrder) => page?.products.find((p) => p.ID === o.productId);
  const productName = (o: POrder) => productOf(o)?.Name || o.productId;
  /* Multi-item (POS) orders summarise as "First item + N more". */
  const orderLabel = (o: POrder) => {
    if (o.items?.length) {
      const first = o.items[0];
      return o.items.length > 1 ? `${first.name} + ${o.items.length - 1} more` : `${first.name}${first.qty > 1 ? ` × ${first.qty}` : ""}`;
    }
    return `${productName(o)}${o.qty > 1 ? ` × ${o.qty}` : ""}`;
  };

  async function onStatus(o: POrder, to: string) {
    if (!page) return;
    setBusyOrder(o.orderId);
    try {
      const updated = await updateOrderStatus(page.id, o.orderId, to);
      setOrders((os) => os.map((x) => (x.orderId === updated.orderId ? updated : x)));
      toast.success(`${o.orderId} marked as ${to}`);
    } catch {
      toast.error("Could not update the order. Please try again.");
    } finally {
      setBusyOrder("");
    }
  }

  async function onBook(o: POrder) {
    if (!page) return;
    setBusyOrder(o.orderId);
    try {
      const updated = await bookCourier(page.id, o.orderId);
      setOrders((os) => os.map((x) => (x.orderId === updated.orderId ? updated : x)));
      toast.success(`Booked — tracking ${updated.shipment?.trackingCode || updated.shipment?.consignmentId || ""}`);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not book the courier.");
    } finally {
      setBusyOrder("");
    }
  }

  async function onTrack(o: POrder) {
    if (!page) return;
    setBusyOrder(o.orderId);
    try {
      const updated = await trackOrder(page.id, o.orderId);
      setOrders((os) => os.map((x) => (x.orderId === updated.orderId ? updated : x)));
    } catch {
      toast.error("Could not refresh the delivery status.");
    } finally {
      setBusyOrder("");
    }
  }

  async function onNote(o: POrder) {
    if (!page || !noteDraft.trim()) return;
    setBusyOrder(o.orderId);
    try {
      const updated = await addOrderNote(page.id, o.orderId, noteDraft.trim());
      setOrders((os) => os.map((x) => (x.orderId === updated.orderId ? updated : x)));
      setNoteDraft("");
    } catch {
      toast.error("Could not save the note. Please try again.");
    } finally {
      setBusyOrder("");
    }
  }

  const saleProduct = page?.products.find((p) => p.ID === sale.productId);
  const saleDelivery = sale.deliveryCharge !== "" ? Number(sale.deliveryCharge) || 0 : sale.area === "outside" ? (page?.config.deliveryOutside ?? 0) : (page?.config.deliveryInside ?? 0);
  const saleTotal = (saleProduct?.Price || 0) * (Number(sale.qty) || 0) + saleDelivery;
  const saleSizes = (saleProduct?.Size || "").split(",").map((s) => s.trim()).filter(Boolean);
  const saleColors = (saleProduct?.Color || "").split(",").map((s) => s.trim()).filter(Boolean);

  async function submitSale(e: React.FormEvent) {
    e.preventDefault();
    if (!page) return;
    setSaleBusy(true);
    setSaleErrors({});
    try {
      const order = await createManualOrder(page.id, {
        name: sale.name.trim(),
        phone: sale.phone.trim(),
        address: sale.address.trim(),
        productId: sale.productId,
        size: sale.size,
        color: sale.color,
        qty: Number(sale.qty) || 1,
        area: sale.area,
        deliveryCharge: sale.deliveryCharge !== "" ? Number(sale.deliveryCharge) || 0 : undefined,
        paid: sale.paid,
        note: sale.note.trim() || undefined,
      });
      setOrders((os) => [order, ...os]);
      setShowSale(false);
      setSale({ name: "", phone: "", address: "", productId: "", size: "", color: "", qty: "1", area: "inside", deliveryCharge: "", paid: false, note: "" });
      toast.success(`Sale added — ${order.orderId}`);
    } catch (err) {
      if (err instanceof ApiError && err.fieldErrors) setSaleErrors(err.fieldErrors);
      toast.error(err instanceof ApiError ? err.message : "Could not add the sale. Please try again.");
    } finally {
      setSaleBusy(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 pb-28 sm:pb-16">
      <div className="pt-7">
        <h1 className="text-[22px] font-extrabold tracking-tight text-navy-deep sm:text-[26px]">Orders</h1>
        <p className="mt-0.5 text-[14px] text-ink-soft">Every sale — from the agent, from your shop link, and the ones you add yourself.</p>
      </div>
      <OwnerNav />

      {loading ? (
        <p className="mt-10 text-[14px] text-ink-soft">Loading…</p>
      ) : !page ? (
        <section className="mt-6 rounded-2xl border border-line bg-panel px-4 py-6 sm:px-6 sm:py-8">
          <h2 className="text-[18px] font-extrabold text-navy-deep">No Page yet</h2>
          <p className="mt-1.5 text-[14px] text-ink-soft">Apply for a Page Agent first — orders appear here once your Page exists.</p>
          <Link href="/apply" className="mt-4 inline-block rounded-[10px] bg-accent px-5 py-2.5 text-[14.5px] font-bold text-accent-ink hover:opacity-90">Start your Page Agent</Link>
        </section>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-3">
            {pages.length > 1 && (
              <div className="no-scrollbar flex min-w-0 max-w-full gap-1 overflow-x-auto rounded-full bg-mist p-1" role="tablist" aria-label="Your pages">
                {pages.map((p) => (
                  <button key={p.id} role="tab" aria-selected={p.id === page.id} onClick={() => setPage(p)} className={`flex-none whitespace-nowrap rounded-full px-3.5 py-1.5 text-[13px] font-semibold transition-colors ${p.id === page.id ? "bg-panel text-ink" : "text-ink-soft hover:text-ink"}`}>
                    {p.name}
                  </button>
                ))}
              </div>
            )}
            <button onClick={() => setShowSale((s) => !s)} className="ml-auto rounded-[10px] bg-accent px-4 py-2 text-[14px] font-bold text-accent-ink hover:opacity-90">
              {showSale ? "Close" : "+ Add a sale"}
            </button>
          </div>

          {showSale && (
            <form onSubmit={submitSale} className="mt-4 rounded-2xl border border-line bg-panel px-4 py-4 sm:px-6 sm:py-5" noValidate>
              <h2 className="text-[16px] font-extrabold text-navy-deep">Add a direct sale</h2>
              <p className="mt-0.5 text-[13.5px] text-ink-soft">Sold it yourself — in person, by phone, or in chat? Record it here. It joins the same order list and gets the next invoice number.</p>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div>
                  <label className={labelCls} htmlFor="s-product">Product</label>
                  <select id="s-product" value={sale.productId} onChange={(e) => setSale({ ...sale, productId: e.target.value, size: "", color: "" })} className={`${inputCls} ${saleErrors.productId ? "border-bad" : ""}`}>
                    <option value="">Pick a product…</option>
                    {page.products.map((p) => (
                      <option key={p.ID} value={p.ID}>{p.Name} — {bdt(p.Price)}</option>
                    ))}
                  </select>
                  {saleErrors.productId && <p className="mt-1.5 text-[12.5px] font-semibold text-bad">{saleErrors.productId}</p>}
                  {page.products.length === 0 && <p className="mt-1.5 text-[12.5px] text-ink-faint">No products yet — teach one in Page setup first.</p>}
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className={labelCls} htmlFor="s-qty">Qty</label>
                    <input id="s-qty" type="number" min={1} value={sale.qty} onChange={(e) => setSale({ ...sale, qty: e.target.value })} className={`${inputCls} tnum`} />
                  </div>
                  <div>
                    <label className={labelCls} htmlFor="s-size">Size</label>
                    {saleSizes.length ? (
                      <select id="s-size" value={sale.size} onChange={(e) => setSale({ ...sale, size: e.target.value })} className={inputCls}>
                        <option value="">—</option>
                        {saleSizes.map((s) => (<option key={s} value={s}>{s}</option>))}
                      </select>
                    ) : (
                      <input id="s-size" value={sale.size} onChange={(e) => setSale({ ...sale, size: e.target.value })} className={inputCls} />
                    )}
                  </div>
                  <div>
                    <label className={labelCls} htmlFor="s-color">Color</label>
                    {saleColors.length ? (
                      <select id="s-color" value={sale.color} onChange={(e) => setSale({ ...sale, color: e.target.value })} className={inputCls}>
                        <option value="">—</option>
                        {saleColors.map((c) => (<option key={c} value={c}>{c}</option>))}
                      </select>
                    ) : (
                      <input id="s-color" value={sale.color} onChange={(e) => setSale({ ...sale, color: e.target.value })} className={inputCls} />
                    )}
                  </div>
                </div>
                <div>
                  <label className={labelCls} htmlFor="s-name">Customer name</label>
                  <input id="s-name" value={sale.name} onChange={(e) => setSale({ ...sale, name: e.target.value })} className={`${inputCls} ${saleErrors.name ? "border-bad" : ""}`} />
                  {saleErrors.name && <p className="mt-1.5 text-[12.5px] font-semibold text-bad">{saleErrors.name}</p>}
                </div>
                <div>
                  <label className={labelCls} htmlFor="s-phone">Customer phone</label>
                  <input id="s-phone" value={sale.phone} onChange={(e) => setSale({ ...sale, phone: e.target.value })} className={`${inputCls} tnum ${saleErrors.phone ? "border-bad" : ""}`} placeholder="01XXXXXXXXX" />
                  {saleErrors.phone && <p className="mt-1.5 text-[12.5px] font-semibold text-bad">{saleErrors.phone}</p>}
                </div>
                <div className="sm:col-span-2">
                  <label className={labelCls} htmlFor="s-address">Delivery address</label>
                  <input id="s-address" value={sale.address} onChange={(e) => setSale({ ...sale, address: e.target.value })} className={inputCls} placeholder="House, road, area, district" />
                </div>
                <div className="flex flex-wrap items-end gap-3">
                  <div>
                    <span className={labelCls}>Delivery area</span>
                    <div className="inline-flex gap-1 rounded-full bg-mist p-1">
                      {(["inside", "outside"] as const).map((a) => (
                        <button key={a} type="button" onClick={() => setSale({ ...sale, area: a })} className={`rounded-full px-3 py-1.5 text-[13px] font-semibold capitalize transition-colors ${sale.area === a ? "bg-panel text-ink" : "text-ink-soft hover:text-ink"}`}>
                          {a}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="w-36">
                    <label className={labelCls} htmlFor="s-delivery">Delivery (BDT)</label>
                    <input id="s-delivery" type="number" min={0} value={sale.deliveryCharge} placeholder={String(saleDelivery)} onChange={(e) => setSale({ ...sale, deliveryCharge: e.target.value })} className={`${inputCls} tnum`} />
                  </div>
                </div>
                <div className="flex items-end gap-3 pb-1">
                  <button type="button" role="switch" aria-checked={sale.paid} aria-label="Already paid" onClick={() => setSale({ ...sale, paid: !sale.paid })} className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${sale.paid ? "bg-accent" : "bg-line"}`}>
                    <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-all ${sale.paid ? "left-[22px]" : "left-0.5"}`} />
                  </button>
                  <span className="text-[14px] font-semibold text-ink">{sale.paid ? "Paid already" : "Cash on delivery"}</span>
                </div>
                <div className="sm:col-span-2">
                  <label className={labelCls} htmlFor="s-note">Note (optional, only you see it)</label>
                  <input id="s-note" value={sale.note} onChange={(e) => setSale({ ...sale, note: e.target.value })} className={inputCls} />
                </div>
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-line pt-4">
                <span className="text-[14px] text-ink-soft">Total{saleProduct ? ` — ${saleProduct.Name} × ${Number(sale.qty) || 0} + delivery` : ""}</span>
                <span className="tnum text-[18px] font-extrabold text-navy-deep">{bdt(saleTotal)}</span>
                <button type="submit" disabled={saleBusy} className="ml-auto rounded-[10px] bg-accent px-5 py-2.5 text-[14.5px] font-bold text-accent-ink hover:opacity-90 disabled:opacity-50">
                  {saleBusy ? "Adding…" : "Add sale"}
                </button>
              </div>
            </form>
          )}

          {/* Filters + search — mobile-first: the status chips are one
              scrollable row (never a wrapped pill blob), search is
              full-width under them; on sm+ they share one row. */}
          <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="no-scrollbar -mx-4 flex gap-1 overflow-x-auto bg-mist px-4 py-1 sm:mx-0 sm:rounded-full sm:px-1">
              {["All", ...ORDER_STATUSES].map((s) => (
                <button key={s} onClick={() => setFilter(s)} className={`flex-none whitespace-nowrap rounded-full px-3 py-1.5 text-[13px] font-semibold transition-colors ${filter === s ? "bg-panel text-ink" : "text-ink-soft hover:text-ink"}`}>
                  {s} <span className="tnum text-ink-faint">{counts[s] || 0}</span>
                </button>
              ))}
            </div>
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search name, phone, order no…" className="w-full rounded-[10px] border border-line bg-panel px-3.5 py-2.5 text-[16px] text-ink outline-none placeholder:text-ink-faint focus:border-accent sm:ml-auto sm:w-[280px] sm:flex-none sm:py-2 sm:text-[14px]" />
          </div>

          {/* List */}
          <section className="mt-4 rounded-2xl border border-line bg-panel px-4 py-2 sm:px-6">
            {visible.length === 0 ? (
              <p className="py-6 text-[14px] text-ink-soft">
                {orders.length === 0 ? "No orders yet. Place a test order in the setup test chat, or add a direct sale above." : "No orders match this filter."}
              </p>
            ) : (
              <ul className="divide-y divide-line">
                {visible.map((o) => {
                  const open = openId === o.orderId;
                  const events = o.events && o.events.length ? o.events : [{ ts: o.date, kind: "created" as const, text: "Order placed through the agent chat" }];
                  return (
                    <li key={o.orderId} className="py-3">
                      <button onClick={() => { setOpenId(open ? "" : o.orderId); setNoteDraft(""); }} className="flex w-full flex-wrap items-baseline gap-x-4 gap-y-1 text-left" aria-expanded={open}>
                        <span className="tnum text-[13px] font-bold text-ink-faint">{o.orderId}</span>
                        <span className="text-[14.5px] font-semibold text-ink">{orderLabel(o)}</span>
                        <span className="text-[13.5px] text-ink-soft">{o.name} · {o.phone}</span>
                        <span className="ml-auto flex items-baseline gap-3">
                          <span className="hidden text-[12px] font-semibold text-ink-faint sm:block">{SOURCE_LABEL[o.source || "agent"]}</span>
                          <span className="text-[13px] font-semibold text-ink-soft">{o.status}</span>
                          <span className="tnum text-[14.5px] font-bold text-ink">{bdt(o.total)}</span>
                        </span>
                      </button>
                      {open && (
                        <div className="mt-3 rounded-[10px] bg-mist px-4 py-4">
                          {o.flag && (
                            <p className="mb-3 rounded-[10px] border border-warn px-3.5 py-2.5 text-[13px] font-semibold text-ink">
                              ⚠ {o.flag}
                            </p>
                          )}
                          <div className="grid gap-4 text-[13.5px] sm:grid-cols-3">
                            <div>
                              <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-faint">Customer</div>
                              <div className="mt-1 font-semibold text-ink">{o.name}</div>
                              <div className="tnum text-ink-soft">{o.phone}</div>
                              <div className="text-ink-soft">{o.address || "—"}</div>
                            </div>
                            <div>
                              <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-faint">Item</div>
                              <div className="mt-1 font-semibold text-ink">{orderLabel(o)}</div>
                              {o.items && o.items.length > 1 ? (
                                <div className="text-ink-soft">{o.items.map((it) => `${it.name} × ${it.qty}`).join(", ")}</div>
                              ) : (
                                <>
                                  <div className="text-ink-soft">{[o.size, o.color].filter(Boolean).join(" · ") || "Standard"}</div>
                                  <div className="tnum text-ink-soft">{bdt(productOf(o)?.Price || 0)} × {o.qty}</div>
                                </>
                              )}
                            </div>
                            <div>
                              <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-faint">Payment</div>
                              <div className="tnum mt-1 font-semibold text-ink">Total {bdt(o.total)}</div>
                              <div className="text-ink-soft">{o.paid ? "Paid already" : "Cash on delivery"}{o.deliveryCharge !== undefined ? ` · delivery ${bdt(o.deliveryCharge)} included` : ""}</div>
                              <div className="text-ink-soft">{fmtDate(o.date)}</div>
                            </div>
                          </div>

                          {/* Courier */}
                          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-3.5">
                            <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-faint">Delivery</span>
                            {o.shipment ? (
                              <>
                                <span className="text-[13.5px] font-semibold text-ink">
                                  Steadfast{o.shipment.trackingCode ? ` · ${o.shipment.trackingCode}` : ""} — {o.shipment.status || "Booked"}
                                </span>
                                <button disabled={busyOrder === o.orderId} onClick={() => onTrack(o)} className="rounded-[10px] border border-line px-3 py-1.5 text-[12.5px] font-bold text-ink hover:border-ink-faint disabled:opacity-50">
                                  Refresh status
                                </button>
                              </>
                            ) : page.courierConnected ? (
                              <button disabled={busyOrder === o.orderId || o.status === "Cancelled" || o.status === "Delivered"} onClick={() => onBook(o)} className="rounded-[10px] bg-accent px-3.5 py-2 text-[13px] font-bold text-accent-ink hover:opacity-90 disabled:opacity-50">
                                Book Steadfast
                              </button>
                            ) : (
                              <Link href="/owner/setup" className="text-[13px] font-semibold text-accent">
                                Connect Steadfast in Page setup to book parcels →
                              </Link>
                            )}
                          </div>

                          <div className="mt-4 flex flex-wrap gap-2">
                            {(NEXT_ACTIONS[o.status] || []).map((a) => (
                              <button key={a.to} disabled={busyOrder === o.orderId} onClick={() => onStatus(o, a.to)} className={`rounded-[10px] px-3.5 py-2 text-[13px] font-bold disabled:opacity-50 ${a.to === "Cancelled" || a.to === "Returned" ? "border border-line text-bad" : "bg-accent text-accent-ink hover:opacity-90"}`}>
                                {a.label}
                              </button>
                            ))}
                            <Link href={`/owner/invoice?page=${encodeURIComponent(page.id)}&order=${encodeURIComponent(o.orderId)}`} className="rounded-[10px] border border-line px-3.5 py-2 text-[13px] font-bold text-ink hover:border-ink-faint">
                              Print invoice
                            </Link>
                          </div>

                          <div className="mt-4 border-t border-line pt-3">
                            <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-faint">Order story</div>
                            <ul className="mt-2 space-y-1.5">
                              {events.map((e, i) => (
                                <li key={i} className="flex gap-3 text-[13px]">
                                  <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${e.kind === "note" ? "bg-warn" : "bg-accent"}`} aria-hidden />
                                  <span className="text-ink">{e.text}</span>
                                  <span className="ml-auto shrink-0 text-ink-faint">{fmtDate(e.ts)}</span>
                                </li>
                              ))}
                            </ul>
                            <form
                              className="mt-3 flex gap-2"
                              onSubmit={(e) => {
                                e.preventDefault();
                                void onNote(o);
                              }}
                            >
                              <input value={noteDraft} onChange={(e) => setNoteDraft(e.target.value)} placeholder="Add a note only you can see…" className="min-w-0 flex-1 rounded-[10px] border border-line bg-panel px-3.5 py-2 text-[13.5px] text-ink outline-none placeholder:text-ink-faint focus:border-accent" />
                              <button type="submit" disabled={busyOrder === o.orderId || !noteDraft.trim()} className="rounded-[10px] border border-line px-3.5 py-2 text-[13px] font-bold text-ink hover:border-ink-faint disabled:opacity-50">
                                Add note
                              </button>
                            </form>
                          </div>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </>
      )}
    </div>
  );
}
