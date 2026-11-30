"use client";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import { fetchOrders, fetchPages, fetchUsage, patchPageConfig, type POrder, type PPage, type PUsage } from "@/api-service/api-service";
import { getSessionUser, getToken } from "@/api-service/interceptor";
import OwnerNav from "./OwnerNav";

function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="min-w-[120px] flex-1 px-4 py-3.5 first:pl-0 sm:px-5">
      <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-faint">{label}</div>
      <div className="tnum mt-1 text-[24px] font-extrabold leading-none text-navy-deep">{value}</div>
      {sub && <div className="mt-1 text-[12.5px] text-ink-soft">{sub}</div>}
    </div>
  );
}

function greetingDhaka(): string {
  const h = Number(new Intl.DateTimeFormat("en-GB", { hour: "2-digit", hour12: false, timeZone: "Asia/Dhaka" }).format(new Date()));
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

export default function DashboardMain() {
  const router = useRouter();
  const [pages, setPages] = useState<PPage[]>([]);
  const [pageId, setPageId] = useState<string>("");
  const [usage, setUsage] = useState<PUsage | null>(null);
  const [orders, setOrders] = useState<POrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyStatus, setBusyStatus] = useState(false);
  const [firstName, setFirstName] = useState("");

  const page = useMemo(() => pages.find((p) => p.id === pageId) || pages[0], [pages, pageId]);

  const loadPageData = useCallback(async (id: string) => {
    const [u, o] = await Promise.all([fetchUsage(id), fetchOrders(id)]);
    setUsage(u);
    setOrders(o);
  }, []);

  useEffect(() => {
    if (!getToken()) {
      router.replace("/owner/login?next=/owner");
      return;
    }
    const u = getSessionUser();
    if (u?.role === "admin") {
      router.replace("/admin");
      return;
    }
    if (u) setFirstName((u.name || "").split(" ")[0]);
    (async () => {
      try {
        const ps = await fetchPages();
        setPages(ps);
        const first = ps.find((p) => p.status === "active") || ps[0];
        if (first) {
          setPageId(first.id);
          await loadPageData(first.id);
        }
      } catch {
        toast.error("Could not load your Pages. Please refresh.");
      } finally {
        setLoading(false);
      }
    })();
  }, [router, loadPageData]);

  async function switchPage(id: string) {
    setPageId(id);
    await loadPageData(id);
  }

  async function togglePause() {
    if (!page) return;
    const current = page.config.agentStatus || "off";
    const next = current === "active" ? "paused" : "active";
    setBusyStatus(true);
    try {
      const updated = await patchPageConfig(page.id, { agentStatus: next });
      setPages((ps) => ps.map((p) => (p.id === page.id ? updated : p)));
      toast.success(next === "paused" ? "Agent paused" : "Agent is live");
    } catch {
      toast.error("The change did not go through. Please try again.");
    } finally {
      setBusyStatus(false);
    }
  }

  if (loading) {
    return (
      <div className="mx-auto w-full max-w-[1240px] px-4 pb-16 sm:px-5">
        <p className="mt-10 text-[14px] text-ink-faint">Loading your dashboard…</p>
      </div>
    );
  }

  const status = page?.config.agentStatus || "off";
  const lowStock = page ? page.products.filter((p) => p.Stock <= 2 && p.Name.trim()) : [];
  const needs: { key: string; title: string; sub: string }[] = [];
  if (page && page.status === "pending") needs.push({ key: "pending", title: "Waiting for approval", sub: "Your Page is in the review queue. We approve Pages in person, in order." });
  if (page && page.verified === false) needs.push({ key: "verify", title: "Prove this Page is yours", sub: `Paste code ${page.verifyCode || ""} into your Page's About section on Facebook, then we mark it verified.` });
  lowStock.forEach((p) => needs.push({ key: `stock-${p.ID}`, title: `Low stock: ${p.Name}`, sub: `${p.Stock} left. Restock soon, or your agent will offer it while it lasts.` }));

  return (
    <div className="mx-auto w-full max-w-[1240px] px-4 pb-16 sm:px-5">
      <div className="mt-6">
        <OwnerNav />
      </div>

      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[26px] font-extrabold tracking-tight text-navy-deep sm:text-[30px]">
            {greetingDhaka()}{firstName ? `, ${firstName}` : ""}
          </h1>
          <p className="mt-1 text-[14px] text-ink-soft">
            {page ? <>Here is what your agent is doing on <strong className="text-ink">{page.name}</strong>.</> : "Your agent's day, at a glance."}
          </p>
        </div>
        {pages.length > 1 && (
          <div className="flex gap-1 rounded-full border border-line bg-panel p-1" role="tablist" aria-label="Your Pages">
            {pages.map((p) => (
              <button key={p.id} role="tab" aria-selected={page?.id === p.id} onClick={() => switchPage(p.id)}
                className={`rounded-full px-3.5 py-1.5 text-[13.5px] font-semibold transition-colors ${page?.id === p.id ? "bg-accent text-accent-ink" : "text-ink-soft hover:text-ink"}`}>
                {p.name}
              </button>
            ))}
          </div>
        )}
      </div>

      {!page ? (
        <section className="mt-6 rounded-2xl border border-line bg-panel px-6 py-8 text-center">
          <h2 className="text-[19px] font-extrabold text-navy-deep">No Page yet</h2>
          <p className="mx-auto mt-2 max-w-[420px] text-[14px] text-ink-soft">Your workspace is ready. Your Page will appear here as soon as your application is approved.</p>
        </section>
      ) : (
        <>
          {/* Status + the four numbers: ONE panel, hairline divided */}
          <section className="mt-6 rounded-2xl border border-line bg-panel">
            <div className="flex flex-wrap items-center gap-3 px-5 py-4 sm:px-6">
              <span className={`h-2.5 w-2.5 flex-none rounded-full ${status === "active" ? "bg-good" : status === "paused" ? "bg-warn" : "bg-ink-faint"}`} aria-hidden="true" />
              <p className="text-[14.5px] text-ink-soft">
                {status === "active" && <>Your agent is <strong className="text-ink">working</strong> — answering customers and taking orders.</>}
                {status === "paused" && <>Your agent is <strong className="text-ink">paused</strong> — customers get a polite holding reply.</>}
                {status === "off" && <>Your agent is <strong className="text-ink">off</strong> — finish the setup to switch it on.</>}
              </p>
              <button onClick={togglePause} disabled={busyStatus || page.status !== "active"}
                className="ml-auto rounded-[10px] bg-accent px-4 py-2 text-[14px] font-bold text-accent-ink transition-opacity hover:opacity-90 disabled:opacity-50">
                {busyStatus ? "Working…" : status === "active" ? "Pause agent" : status === "paused" ? "Resume agent" : "Setup not finished"}
              </button>
            </div>
            <div className="flex flex-wrap border-t border-line px-1 sm:px-3">
              <Stat label="Orders" value={String(usage?.orders ?? 0)} sub="Taken by your agent" />
              <Stat label="Sales" value={`BDT ${(usage?.orderValueBDT ?? 0).toLocaleString("en-US")}`} sub="From agent orders" />
              <Stat label="Customer taps" value={String(usage?.taps ?? 0)} sub="Buttons tapped in chat" />
              <Stat label="AI replies" value={String(usage?.geminiCalls ?? 0)} sub="Free-form answers sent" />
            </div>
          </section>

          {/* Needs you: hairline rows in one panel */}
          <section className="mt-6 rounded-2xl border border-line bg-panel">
            <div className="px-5 pt-5 sm:px-6">
              <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-faint">Needs you</div>
            </div>
            {needs.length === 0 ? (
              <p className="px-5 pb-5 pt-2 text-[14.5px] text-ink-soft sm:px-6">Nothing needs you right now. Your agent has the day.</p>
            ) : (
              <div className="mt-1 divide-y divide-line pb-2">
                {needs.map((n) => (
                  <div key={n.key} className="px-5 py-3.5 sm:px-6">
                    <div className="text-[14.5px] font-bold text-ink">{n.title}</div>
                    <div className="mt-0.5 text-[13.5px] text-ink-soft">{n.sub}</div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Recent orders: hairline rows, numbers right */}
          <section className="mt-6 rounded-2xl border border-line bg-panel">
            <div className="px-5 pt-5 sm:px-6">
              <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-faint">Recent orders</div>
            </div>
            {orders.length === 0 ? (
              <p className="px-5 pb-5 pt-2 text-[14.5px] text-ink-soft sm:px-6">No orders yet — orders your agent takes will appear here, newest first.</p>
            ) : (
              <div className="mt-1 divide-y divide-line pb-2">
                {orders.slice(0, 5).map((o) => (
                  <div key={o.id} className="flex items-baseline justify-between gap-4 px-5 py-3.5 sm:px-6">
                    <div>
                      <span className="text-[14.5px] font-bold text-ink">{o.product || "Order"}</span>
                      <span className="text-[13px] text-ink-faint"> · {o.customer || o.id}{o.status ? ` · ${o.status}` : ""}</span>
                    </div>
                    <span className="tnum text-[14.5px] font-extrabold text-navy-deep">{typeof o.total === "number" ? `BDT ${o.total.toLocaleString("en-US")}` : ""}</span>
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
