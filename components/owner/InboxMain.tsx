"use client";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import toast from "react-hot-toast";
import {
  bookCourier,
  fetchActivity,
  fetchCustomers,
  fetchOrders,
  fetchPages,
  fetchUsage,
  patchPageConfig,
  updateOrderStatus,
  type PActivityItem,
  type PCustomer,
  type POrder,
  type PPage,
  type PUsage,
} from "@/api-service/api-service";
import { ApiError, clearSession } from "@/api-service/interceptor";
import OwnerNav from "./OwnerNav";

/* Seller Inbox (2026-12-13): one command screen for the seller's day.
   Rival lesson (AI Kommerce): customer, history, delivery record and
   next action on ONE screen — no hunting through tabs. Everything
   here is real data from existing doors: customers + orders +
   activity + usage. Delivery % is from THIS shop's own finished
   orders only (delivered vs cancelled/returned) — never invented,
   never another shop's history. Slash replies are built from the
   owner's own FAQ/products/delivery charges; tapping copies the
   text to paste in Messenger (the agent already auto-replies when
   AI Sales is on — these are for when the owner answers by hand). */

const tk = (n: number) => `৳${Math.round(n || 0).toLocaleString("en-IN")}`;

function whenLabel(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Dhaka" });
  const key = d.toLocaleDateString("en-CA", { timeZone: "Asia/Dhaka" });
  const time = d.toLocaleTimeString("en-GB", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Dhaka" });
  if (key === today) return time;
  return `${d.toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "Asia/Dhaka" })} · ${time}`;
}

type Risk = { label: string; cls: string };

function riskOf(c: PCustomer, orders: POrder[]): Risk {
  const mine = orders.filter((o) => o.phone === c.phone);
  const delivered = mine.filter((o) => o.status === "Delivered").length;
  const bad = mine.filter((o) => o.status === "Cancelled" || o.status === "Returned").length;
  const finished = delivered + bad;
  if (c.flag || (bad >= 2 && finished > 0 && delivered / finished < 0.5))
    return { label: "Risky — check first", cls: "bg-bad/10 text-bad" };
  if (bad >= 1) return { label: "Watch", cls: "bg-warn/15 text-warn" };
  if (delivered >= 1) return { label: "Good buyer", cls: "bg-good/10 text-good" };
  return { label: "New customer", cls: "bg-mist text-ink-soft" };
}

function deliveryPct(orders: POrder[]): { pct: number | null; delivered: number; bad: number } {
  const delivered = orders.filter((o) => o.status === "Delivered").length;
  const bad = orders.filter((o) => o.status === "Cancelled" || o.status === "Returned").length;
  const finished = delivered + bad;
  return { pct: finished ? Math.round((delivered / finished) * 100) : null, delivered, bad };
}

const FILTERS = ["All", "Needs action", "Repeat", "Risky"] as const;

export default function InboxMain() {
  const [pages, setPages] = useState<PPage[]>([]);
  const [page, setPage] = useState<PPage | null>(null);
  const [customers, setCustomers] = useState<PCustomer[]>([]);
  const [orders, setOrders] = useState<POrder[]>([]);
  const [activity, setActivity] = useState<PActivityItem[]>([]);
  const [usage, setUsage] = useState<PUsage | null>(null);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("All");
  const [selectedPhone, setSelectedPhone] = useState<string | null>(null);
  const [slash, setSlash] = useState("");
  const [customReplies, setCustomReplies] = useState<{ key: string; text: string }[]>(() => {
    if (typeof window === "undefined") return [];
    try {
      const saved = JSON.parse(localStorage.getItem("gomostha-saved-replies") || "[]");
      return Array.isArray(saved) ? saved.filter((r) => r?.key && r?.text) : [];
    } catch { return []; }
  });
  const [busy, setBusy] = useState("");
  const detailRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    (async () => {
      try {
        const list = await fetchPages();
        setPages(list);
        if (list.length) setPage(list[0]);
      } catch (err) {
        if (err instanceof ApiError && err.status === 401) {
          clearSession();
          window.location.href = "/owner/login?next=/owner/inbox";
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
    let live = true;
    (async () => {
      const [cs, os, act, u] = await Promise.all([
        fetchCustomers(page.id), fetchOrders(page.id), fetchActivity(page.id), fetchUsage(page.id),
      ]);
      if (!live) return;
      setCustomers(cs); setOrders(os); setActivity(act); setUsage(u);
      setSelectedPhone((prev) => prev && cs.some((c) => c.phone === prev) ? prev : cs[0]?.phone ?? null);
    })();
    return () => { live = false; };
  }, [page?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const ordersOf = (phone: string) => orders.filter((o) => o.phone === phone);
  const needsAction = (c: PCustomer) => ordersOf(c.phone).some((o) => o.status === "Unconfirmed");

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return customers.filter((c) => {
      if (q && !c.name.toLowerCase().includes(q) && !c.phone.includes(q)) return false;
      if (filter === "Needs action") return needsAction(c);
      if (filter === "Repeat") return c.orders - c.cancelled >= 2;
      if (filter === "Risky") return riskOf(c, orders).label.startsWith("Risky") || riskOf(c, orders).label === "Watch";
      return true;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [customers, orders, query, filter]);

  const selected = customers.find((c) => c.phone === selectedPhone) || null;
  const selOrders = selected ? ordersOf(selected.phone) : [];
  const selDelivery = deliveryPct(selOrders);
  const pendingCount = orders.filter((o) => o.status === "Unconfirmed").length;
  const status = page?.config.agentStatus || "off";
  const salesOn = Boolean(page?.services?.["sales-chat"]);

  /* Slash replies from the owner's own taught facts only. */
  const savedReplies = useMemo(() => {
    if (!page) return customReplies;
    const cfg = page.config;
    const built: { key: string; text: string }[] = [
      { key: "delivery", text: `Delivery charge: inside Dhaka ${tk(cfg.deliveryInside)}, outside Dhaka ${tk(cfg.deliveryOutside)}. Cash on delivery available.` },
      { key: "order", text: "To order, please send your name, phone number and full address. We will confirm right away." },
      ...page.products.slice(0, 8).map((p) => ({
        key: p.Name.toLowerCase().replace(/\s+/g, "-").slice(0, 24),
        text: `${p.Name} — ${tk(p.Price)}${p.OldPrice ? ` (was ${tk(p.OldPrice)})` : ""}. Cash on delivery. To order, send name, phone and address.`,
      })),
      ...page.examples.slice(0, 8).map((e, i) => ({ key: `faq-${i + 1}`, text: e.Answer })),
    ];
    return [...customReplies, ...built];
  }, [page, customReplies]);

  const slashShown = slash.startsWith("/")
    ? savedReplies.filter((r) => r.key.includes(slash.slice(1).toLowerCase()))
    : [];

  async function copyReply(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      toast.success("Copied — paste it in Messenger.");
      setSlash("");
    } catch {
      toast.error("Copy failed on this browser.");
    }
  }

  function addCustomReply() {
    const text = slash.trim();
    if (!text || text.startsWith("/")) return;
    const key = text.toLowerCase().replace(/[^a-z0-9 ]/g, "").split(" ").slice(0, 2).join("-") || `reply-${customReplies.length + 1}`;
    const next = [{ key, text }, ...customReplies].slice(0, 20);
    setCustomReplies(next);
    localStorage.setItem("gomostha-saved-replies", JSON.stringify(next));
    setSlash("");
    toast.success(`Saved as /${key}`);
  }

  async function togglePause() {
    if (!page || busy) return;
    const next = status === "paused" ? "active" : "paused";
    setBusy("pause");
    try {
      const updated = await patchPageConfig(page.id, { agentStatus: next });
      setPage(updated);
      setPages((ps) => ps.map((p) => (p.id === updated.id ? updated : p)));
      toast.success(next === "paused" ? "Agent paused" : "Agent is live again");
    } catch { toast.error("Could not change the agent. Please try again."); }
    finally { setBusy(""); }
  }

  async function actOnOrder(o: POrder, kind: "confirm" | "book") {
    if (!page || busy) return;
    setBusy(o.orderId + kind);
    try {
      const updated = kind === "confirm"
        ? await updateOrderStatus(page.id, o.orderId, "Confirmed")
        : await bookCourier(page.id, o.orderId);
      setOrders((os) => os.map((x) => (x.orderId === updated.orderId ? updated : x)));
      toast.success(kind === "confirm" ? "Order confirmed." : `Booked with Steadfast${updated.shipment?.trackingCode ? ` · ${updated.shipment.trackingCode}` : ""}`);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not do that. Please try again.");
    } finally { setBusy(""); }
  }

  function pick(c: PCustomer) {
    setSelectedPhone(c.phone);
    if (window.innerWidth < 1024) {
      setTimeout(() => detailRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 60);
    }
  }

  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 pb-28 sm:pb-16">
      <header className="flex flex-wrap items-end justify-between gap-3 pb-4 pt-6">
        <div>
          <h1 className="text-[22px] font-extrabold tracking-tight text-navy-deep sm:text-[26px]">Inbox</h1>
          <p className="mt-0.5 text-[14px] text-ink-soft">Customers, their history and the next action — one screen.</p>
        </div>
        {page && (
          <div className="flex items-center gap-2">
            <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12.5px] font-bold ${status === "active" && salesOn ? "bg-good/10 text-good" : "bg-warn/15 text-warn"}`}>
              <span className={`h-2 w-2 rounded-full ${status === "active" && salesOn ? "bg-good" : "bg-warn"}`} aria-hidden />
              {status === "active" && salesOn ? "Agent live · auto-replying" : status === "paused" ? "Agent paused" : "Agent off"}
            </span>
            <button type="button" onClick={togglePause} disabled={busy === "pause"} className="rounded-full border border-line bg-panel px-3.5 py-1.5 text-[12.5px] font-bold text-ink disabled:opacity-50">
              {status === "paused" ? "Resume" : "Pause"}
            </button>
          </div>
        )}
      </header>
      <OwnerNav />

      {pages.length > 1 && (
        <div className="no-scrollbar -mx-4 mb-4 flex gap-1.5 overflow-x-auto px-4">
          {pages.map((p) => (
            <button key={p.id} type="button" onClick={() => setPage(p)} className={`flex-none whitespace-nowrap rounded-full border px-3.5 py-1.5 text-[13px] font-semibold ${page?.id === p.id ? "border-accent bg-accent/10 text-navy-deep" : "border-line bg-panel text-ink-soft"}`}>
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
          {/* Today strip — real counts only */}
          <section className="grid grid-cols-4 overflow-hidden rounded-2xl border border-line bg-panel">
            {[
              ["Buyers", String(customers.length)],
              ["To do", String(pendingCount)],
              ["Orders", String(orders.length)],
              ["AI replies", String(usage?.events ?? 0)],
            ].map(([label, value], i) => (
              <div key={label} className={`px-3 py-3 sm:px-5 ${i > 0 ? "border-l border-line" : ""}`}>
                <div className="truncate text-[10.5px] font-semibold uppercase tracking-[0.06em] text-ink-faint">{label}</div>
                <div className="tnum text-[20px] font-extrabold text-navy-deep sm:text-[24px]">{value}</div>
              </div>
            ))}
          </section>

          {page.fbConnection?.state === "disconnected" && (
            <p className="mt-3 rounded-xl bg-bad/10 px-4 py-3 text-[13.5px] font-semibold text-bad">
              Facebook disconnected this Page — the agent is paused. <Link href="/owner/setup" className="underline">Reconnect in Page setup</Link>
            </p>
          )}

          <div className="mt-4 grid gap-4 lg:grid-cols-[380px_1fr]">
            {/* Customer list */}
            <section className="overflow-hidden rounded-2xl border border-line bg-panel">
              <div className="border-b border-line p-3">
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search name or phone…"
                  className="w-full rounded-full border border-line bg-mist/50 px-4 py-2.5 text-[16px] text-ink outline-none focus:border-accent sm:text-[14px]"
                />
                <div className="no-scrollbar -mx-1 mt-2.5 flex gap-1.5 overflow-x-auto px-1">
                  {FILTERS.map((f) => (
                    <button key={f} type="button" onClick={() => setFilter(f)} className={`flex-none whitespace-nowrap rounded-full px-3 py-1 text-[12.5px] font-bold ${filter === f ? "bg-accent text-accent-ink" : "bg-mist text-ink-soft"}`}>
                      {f}{f === "Needs action" && pendingCount ? ` (${pendingCount})` : ""}
                    </button>
                  ))}
                </div>
              </div>
              {shown.length === 0 ? (
                <p className="px-5 py-8 text-center text-[13.5px] leading-relaxed text-ink-soft">
                  {customers.length === 0
                    ? "No customers yet. When a buyer orders — agent, shop or Sell screen — they appear here with their full history."
                    : "Nobody matches this view."}
                </p>
              ) : (
                <div className="divide-y divide-line lg:max-h-[640px] lg:overflow-y-auto">
                  {shown.map((c) => {
                    const risk = riskOf(c, orders);
                    const d = deliveryPct(ordersOf(c.phone));
                    const active = c.phone === selectedPhone;
                    return (
                      <button key={c.phone} type="button" onClick={() => pick(c)} className={`flex w-full items-center gap-3 px-4 py-3 text-left transition-colors ${active ? "bg-accent/10" : "hover:bg-mist/60"}`}>
                        <span className="relative flex h-11 w-11 flex-none items-center justify-center rounded-full bg-mist text-[16px] font-extrabold text-navy">
                          {c.name.charAt(0) || "?"}
                          {needsAction(c) && <span className="absolute -right-0.5 -top-0.5 h-3 w-3 rounded-full border-2 border-panel bg-warn" aria-label="Needs action" />}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[14.5px] font-bold text-ink">{c.name}</span>
                          <span className="tnum block truncate text-[12px] text-ink-faint">{c.phone} · {whenLabel(c.lastOrderAt)}</span>
                          <span className={`mt-1 inline-block rounded-full px-2 py-0.5 text-[11px] font-bold ${risk.cls}`}>{risk.label}</span>
                        </span>
                        <span className="flex-none text-right">
                          <span className="tnum block text-[15px] font-extrabold text-navy-deep">{d.pct === null ? "—" : `${d.pct}%`}</span>
                          <span className="block text-[11px] text-ink-faint">delivery · {c.orders} order{c.orders > 1 ? "s" : ""}</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Detail */}
            <div ref={detailRef} className="scroll-mt-4 space-y-4">
              {selected ? (
                <section className="rounded-2xl border border-line bg-panel p-4 sm:p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h2 className="truncate text-[18px] font-extrabold text-navy-deep">{selected.name}</h2>
                      <p className="tnum text-[13px] text-ink-faint">{selected.phone} · customer since {whenLabel(selected.firstOrderAt)}</p>
                      {selOrders[0]?.address && <p className="mt-0.5 text-[13px] text-ink-soft">{selOrders[0].address}</p>}
                    </div>
                    <span className={`rounded-full px-2.5 py-1 text-[12px] font-bold ${riskOf(selected, orders).cls}`}>{riskOf(selected, orders).label}</span>
                  </div>
                  {selected.flag && <p className="mt-3 rounded-lg bg-bad/10 px-3 py-2 text-[12.5px] font-semibold text-bad">{selected.flag}</p>}

                  <div className="mt-4 grid grid-cols-4 gap-2 text-center">
                    {[
                      ["Delivery", selDelivery.pct === null ? "No record" : `${selDelivery.pct}%`],
                      ["Delivered", String(selDelivery.delivered)],
                      ["Cancelled", String(selDelivery.bad)],
                      ["Spent", tk(selected.spent)],
                    ].map(([label, value]) => (
                      <div key={label} className="rounded-xl bg-mist px-2 py-2.5">
                        <div className="tnum truncate text-[16px] font-extrabold text-navy-deep">{value}</div>
                        <div className="text-[11px] font-semibold text-ink-faint">{label}</div>
                      </div>
                    ))}
                  </div>
                  <p className="mt-2 text-[11.5px] text-ink-faint">Delivery % counts only this shop&apos;s finished orders (delivered vs cancelled/returned).</p>
                  {selected.topProducts.length > 0 && (
                    <p className="mt-2 text-[13px] text-ink-soft">Usually buys: <span className="font-semibold text-ink">{selected.topProducts.join(", ")}</span></p>
                  )}

                  <h3 className="mt-5 text-[12px] font-bold uppercase tracking-[0.08em] text-ink-faint">Orders</h3>
                  <div className="mt-2 divide-y divide-line">
                    {selOrders.slice(0, 6).map((o) => (
                      <div key={o.orderId} className="flex flex-wrap items-center gap-x-3 gap-y-2 py-2.5 text-[13px]">
                        <span className="tnum font-bold text-ink">{o.orderId}</span>
                        <span className="min-w-0 flex-1 truncate text-ink-soft">
                          {(o.items?.map((i) => `${i.name} ×${i.qty}`).join(", ")) || page.products.find((p) => p.ID === o.productId)?.Name || "Order"}
                          {o.shipment ? ` · Steadfast ${o.shipment.trackingCode || o.shipment.status || "booked"}` : ""}
                        </span>
                        <span className="tnum font-bold text-ink">{tk(o.total)}</span>
                        <span className="rounded-full bg-mist px-2 py-0.5 text-[11.5px] font-bold text-ink-soft">{o.status}</span>
                        {o.status === "Unconfirmed" && (
                          <button type="button" disabled={busy === o.orderId + "confirm"} onClick={() => actOnOrder(o, "confirm")} className="rounded-full bg-accent px-3 py-1 text-[12px] font-bold text-accent-ink disabled:opacity-50">
                            Confirm
                          </button>
                        )}
                        {o.status === "Confirmed" && !o.shipment && page.courierConnected && (
                          <button type="button" disabled={busy === o.orderId + "book"} onClick={() => actOnOrder(o, "book")} className="rounded-full bg-accent px-3 py-1 text-[12px] font-bold text-accent-ink disabled:opacity-50">
                            Send to Steadfast
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Link href="/owner/orders" className="rounded-full border border-line px-3.5 py-1.5 text-[12.5px] font-bold text-ink">All orders</Link>
                    <Link href="/owner/pos" className="rounded-full border border-line px-3.5 py-1.5 text-[12.5px] font-bold text-ink">New sale</Link>
                    <a href={`tel:${selected.phone}`} className="rounded-full border border-line px-3.5 py-1.5 text-[12.5px] font-bold text-ink">Call customer</a>
                  </div>
                </section>
              ) : (
                <section className="rounded-2xl border border-line bg-panel p-5">
                  <h2 className="text-[16px] font-extrabold text-navy-deep">Your command center is ready</h2>
                  <p className="mt-1 text-[13.5px] leading-relaxed text-ink-soft">
                    {salesOn && status === "active"
                      ? "The agent is answering customers itself. New buyers land here with history, delivery record and one-tap actions."
                      : "Turn the agent on in Page setup, add products, and buyers will land here with history and one-tap actions."}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Link href="/owner/setup" className="rounded-full bg-accent px-4 py-2 text-[13px] font-bold text-accent-ink">Page setup</Link>
                    <Link href="/owner/products" className="rounded-full border border-line px-4 py-2 text-[13px] font-bold text-ink">Products</Link>
                  </div>
                </section>
              )}

              {/* Slash saved replies */}
              <section className="rounded-2xl border border-line bg-panel p-4 sm:p-5">
                <h3 className="text-[14px] font-extrabold text-navy-deep">Quick replies</h3>
                <p className="mt-0.5 text-[12.5px] text-ink-soft">
                  {salesOn && status === "active"
                    ? "Agent auto-replies already. For hand replies: type / then tap to copy into Messenger."
                    : "Type / then tap to copy into Messenger. Type your own text and Save to keep it."}
                </p>
                <div className="mt-3 flex gap-2">
                  <input
                    value={slash}
                    onChange={(e) => setSlash(e.target.value)}
                    placeholder="/delivery, /order, product name…"
                    className="min-w-0 flex-1 rounded-full border border-line bg-mist/50 px-4 py-2.5 text-[16px] text-ink outline-none focus:border-accent sm:text-[14px]"
                  />
                  <button type="button" onClick={addCustomReply} disabled={!slash.trim() || slash.startsWith("/")} className="flex-none rounded-full bg-accent px-4 py-2.5 text-[13px] font-bold text-accent-ink disabled:opacity-40">
                    Save
                  </button>
                </div>
                <div className="mt-3 space-y-2">
                  {(slash.startsWith("/") ? slashShown : savedReplies.slice(0, 4)).map((r, i) => (
                    <button key={`${r.key}-${i}`} type="button" onClick={() => copyReply(r.text)} className="block w-full rounded-xl bg-mist px-3.5 py-2.5 text-left transition-colors hover:bg-accent/10">
                      <span className="text-[12px] font-extrabold text-accent">/{r.key}</span>
                      <span className="mt-0.5 line-clamp-2 block text-[13px] text-ink-soft">{r.text}</span>
                    </button>
                  ))}
                  {slash.startsWith("/") && slashShown.length === 0 && (
                    <p className="text-[13px] text-ink-faint">No saved reply matches. Clear the / and type your own, then Save.</p>
                  )}
                </div>
              </section>

              {/* Page activity */}
              <section className="rounded-2xl border border-line bg-panel p-4 sm:p-5">
                <div className="flex items-center justify-between">
                  <h3 className="text-[14px] font-extrabold text-navy-deep">Latest on your Page</h3>
                  <Link href="/owner/activity" className="text-[12.5px] font-bold text-accent">Full activity</Link>
                </div>
                {activity.length === 0 ? (
                  <p className="mt-2 text-[13px] text-ink-soft">Nothing yet — customer taps, agent replies and orders show here as they happen.</p>
                ) : (
                  <ul className="mt-2 divide-y divide-line">
                    {activity.slice(0, 6).map((it, i) => (
                      <li key={`${it.ts}-${i}`} className="flex items-baseline gap-3 py-2 text-[13px]">
                        <span className="min-w-0 flex-1 truncate text-ink">{it.text}</span>
                        <span className="tnum flex-none text-[12px] text-ink-faint">{whenLabel(it.ts)}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
