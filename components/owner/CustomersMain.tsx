"use client";
import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import { fetchCustomers, fetchPages, type PCustomer, type PPage } from "@/api-service/api-service";
import { ApiError, clearSession } from "@/api-service/interceptor";
import OwnerNav from "./OwnerNav";

/* Customers (Phase C, 2026-12-02): the CRM is the owner's orders read
   by person. The backend aggregates buyers by phone — biggest
   spenders first, repeat buyers visible, fake-order phones flagged.
   Nothing is typed twice: every door (agent, shop, POS) feeds it. */

const tk = (n: number) => `৳${Math.round(n).toLocaleString("en-IN")}`;

function dateLabel(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Dhaka" });
}

export default function CustomersMain() {
  const [pages, setPages] = useState<PPage[]>([]);
  const [page, setPage] = useState<PPage | null>(null);
  const [customers, setCustomers] = useState<PCustomer[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [openPhone, setOpenPhone] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const list = await fetchPages();
        setPages(list);
        if (list.length) setPage(list[0]);
      } catch (err) {
        if (err instanceof ApiError && err.status === 401) {
          clearSession();
          window.location.href = "/owner/login?next=/owner/customers";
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
      const cs = await fetchCustomers(page.id);
      if (live) setCustomers(cs);
    })();
    return () => { live = false; };
  }, [page]);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter((c) => c.name.toLowerCase().includes(q) || c.phone.includes(q));
  }, [customers, query]);

  const repeats = customers.filter((c) => c.orders - c.cancelled >= 2).length;
  const flagged = customers.filter((c) => c.flag).length;
  const revenue = customers.reduce((a, c) => a + c.spent, 0);

  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 pb-28 sm:pb-16">
      <header className="pb-4 pt-6">
        <h1 className="text-[22px] font-extrabold tracking-tight text-navy-deep">Customers</h1>
        <p className="mt-1 text-[14px] text-ink-soft">Everyone who bought from you, built automatically from your orders.</p>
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
          <section className="grid grid-cols-2 overflow-hidden rounded-2xl border border-line bg-panel lg:grid-cols-4">
            {[
              ["Customers", String(customers.length)],
              ["Repeat buyers", String(repeats)],
              ["Revenue from them", tk(revenue)],
              ["Flagged phones", String(flagged)],
            ].map(([label, value], i) => (
              <div key={label} className={`px-4 py-3.5 sm:px-6 sm:py-4 ${i > 0 ? "border-l border-line" : ""} ${i >= 2 ? "max-lg:border-t max-lg:border-line" : ""} ${i === 2 ? "max-lg:border-l-0" : ""}`}>
                <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-faint">{label}</div>
                <div className="tnum mt-0.5 text-[24px] font-extrabold text-navy-deep">{value}</div>
              </div>
            ))}
          </section>

          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by name or phone…"
            className="mt-4 w-full rounded-full border border-line bg-panel px-4 py-2.5 text-[16px] text-ink outline-none focus:border-accent sm:text-[14px]"
          />

          <section className="mt-4 overflow-hidden rounded-2xl border border-line bg-panel">
            {shown.length === 0 ? (
              <p className="px-4 py-8 text-center text-[14px] leading-relaxed text-ink-soft sm:px-6">
                {customers.length === 0
                  ? "No customers yet. When orders come in with a phone number — from the agent, your shop, or the Sell screen — the buyers appear here by themselves."
                  : "No customer matches that search."}
              </p>
            ) : (
              <div className="divide-y divide-line">
                {shown.map((c) => (
                  <div key={c.phone} className="px-4 py-3.5 sm:px-6">
                    <button type="button" onClick={() => setOpenPhone(openPhone === c.phone ? null : c.phone)} className="flex w-full items-center gap-3 text-left">
                      <span className="flex h-11 w-11 flex-none items-center justify-center rounded-full bg-mist text-[16px] font-extrabold text-navy">{c.name.charAt(0)}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[14.5px] font-bold text-ink">{c.name}</span>
                        <span className="tnum block text-[12.5px] text-ink-faint">{c.phone} · last order {dateLabel(c.lastOrderAt)}</span>
                      </span>
                      <span className="flex-none text-right">
                        <span className="tnum block text-[15px] font-extrabold text-navy-deep">{tk(c.spent)}</span>
                        <span className="block text-[12px] text-ink-faint">{c.orders} order{c.orders > 1 ? "s" : ""}</span>
                      </span>
                    </button>
                    {c.flag && (
                      <p className="mt-2 rounded-lg bg-bad/10 px-3 py-2 text-[12.5px] font-semibold text-bad">{c.flag}</p>
                    )}
                    {openPhone === c.phone && (
                      <div className="mt-3 rounded-xl bg-mist p-3.5">
                        {c.topProducts.length > 0 && (
                          <p className="text-[13px] text-ink-soft">Usually buys: <span className="font-semibold text-ink">{c.topProducts.join(", ")}</span></p>
                        )}
                        <div className="mt-2 divide-y divide-line">
                          {c.recent.map((r) => (
                            <div key={r.orderId} className="flex items-baseline gap-3 py-1.5 text-[13px]">
                              <span className="tnum flex-none font-semibold text-ink">{r.orderId}</span>
                              <span className="min-w-0 flex-1 truncate text-ink-soft">{r.label}</span>
                              <span className="flex-none text-ink-faint">{r.status}</span>
                              <span className="tnum flex-none font-semibold text-ink">{tk(r.total)}</span>
                            </div>
                          ))}
                        </div>
                        <p className="mt-2 text-[12px] text-ink-faint">Customer since {dateLabel(c.firstOrderAt)}{c.cancelled > 0 ? ` · ${c.cancelled} cancelled/returned` : ""}</p>
                      </div>
                    )}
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
