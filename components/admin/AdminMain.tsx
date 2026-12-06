"use client";

/**
 * Platform control — the admin's own dashboard (/admin, behind
 * /admin/login). Four views: Overview, Applications, Users, Pages.
 * Opening a Page shows EVERYTHING its owner set up: connection truth,
 * shop facts, products, taught answers, jobs, wholesale, usage, orders.
 */
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import {
  decideApplication,
  fetchAdminApplications,
  fetchAdminOverview,
  extendSubscriptionAdmin, fetchAdminPageDetail,
  fetchAdminPages,
  fetchAdminUsers,
  type PAdminPageDetail,
  type PAdminPageRow,
  type PAdminUser,
  type PApplication,
} from "@/api-service/api-service";
import { ApiError, clearSession, getSessionUser, getToken } from "@/api-service/interceptor";

const bdt = (n: number) => `৳${Math.round(n || 0).toLocaleString("en-IN")}`;
type Tab = "overview" | "applications" | "users" | "pages";

function Fact({ k, v }: { k: string; v: React.ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-2">
      <dt className="shrink-0 text-ink-soft">{k}</dt>
      <dd className="text-right font-semibold text-ink">{v}</dd>
    </div>
  );
}

export default function AdminMain() {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("overview");
  const [overview, setOverview] = useState<Record<string, unknown> | null>(null);
  const [apps, setApps] = useState<PApplication[]>([]);
  const [pages, setPages] = useState<PAdminPageRow[]>([]);
  const [users, setUsers] = useState<PAdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState("");
  const [detail, setDetail] = useState<PAdminPageDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [subBusy, setSubBusy] = useState(false);
  async function renewSub(days: number, plan: string) {
    if (!detail) return;
    setSubBusy(true);
    try {
      await extendSubscriptionAdmin(detail.page.id, { days, plan });
      setDetail(await fetchAdminPageDetail(detail.page.id));
      toast.success(`Subscription extended by ${days} days`);
    } catch {
      toast.error("Could not update the subscription.");
    } finally {
      setSubBusy(false);
    }
  }
  async function endSub() {
    if (!detail) return;
    setSubBusy(true);
    try {
      await extendSubscriptionAdmin(detail.page.id, { action: "end" });
      setDetail(await fetchAdminPageDetail(detail.page.id));
      toast.success("Subscription ended — agent paused, shop closed, selling off");
    } catch {
      toast.error("Could not update the subscription.");
    } finally {
      setSubBusy(false);
    }
  }
  const [openUser, setOpenUser] = useState("");

  const load = useCallback(async () => {
    const [o, a, p, u] = await Promise.all([
      fetchAdminOverview(), fetchAdminApplications(), fetchAdminPages(), fetchAdminUsers(),
    ]);
    setOverview(o);
    setApps(a);
    setPages(p);
    setUsers(u);
  }, []);

  useEffect(() => {
    const u = getSessionUser();
    if (!getToken() || u?.role !== "admin") {
      router.replace("/admin/login");
      return;
    }
    load().catch(() => toast.error("Could not load the admin view.")).finally(() => setLoading(false));
  }, [router, load]);

  async function act(id: string, fn: () => Promise<void>, okMsg: string) {
    setBusyId(id);
    try {
      await fn();
      toast.success(okMsg);
      await load();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "That did not go through.");
    } finally {
      setBusyId("");
    }
  }

  async function openPage(id: string) {
    setDetailLoading(true);
    try {
      setDetail(await fetchAdminPageDetail(id));
    } catch {
      toast.error("Could not open that Page.");
    } finally {
      setDetailLoading(false);
    }
  }

  const totals = (overview?.totals || {}) as Record<string, number>;
  const activity = (overview?.activity || []) as { text: string; time: string; pageName?: string }[];
  const pending = apps.filter((a) => a.status === "pending");
  const pageRowById = (id?: string) => pages.find((p) => p.id === id);

  const tabBtn = (t: Tab, label: string, badge?: number) => (
    <button key={t} onClick={() => { setTab(t); setDetail(null); }} className={`rounded-full px-4 py-2 text-[13.5px] font-bold ${tab === t && !detail ? "bg-accent text-accent-ink" : "text-ink-soft hover:text-ink"}`}>
      {label}{badge ? ` · ${badge}` : ""}
    </button>
  );

  return (
    <div className="mx-auto w-full max-w-[1240px] px-4 pb-16 sm:px-5">
      <div className="mt-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-faint">Admin</div>
          <h1 className="mt-1 text-[26px] font-extrabold tracking-tight text-navy-deep sm:text-[30px]">Platform control</h1>
        </div>
        <button type="button" onClick={() => { clearSession(); router.replace("/"); }} className="text-[13.5px] font-semibold text-bad">Log out</button>
      </div>

      <nav className="mt-5 flex flex-wrap gap-1.5" aria-label="Admin views">
        {tabBtn("overview", "Overview")}
        {tabBtn("applications", "Applications", pending.length)}
        {tabBtn("users", "Users")}
        {tabBtn("pages", "Pages")}
      </nav>

      {detailLoading && <p className="mt-8 text-[14.5px] text-ink-soft">Opening the Page…</p>}

      {/* ---------- PAGE DETAIL: everything the owner set up ---------- */}
      {detail && !detailLoading && (
        <div className="mt-6">
          <button onClick={() => setDetail(null)} className="text-[13.5px] font-bold text-accent">← Back to the list</button>
          <div className="mt-3 flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-[24px] font-extrabold tracking-tight text-navy-deep">{detail.page.name}</h2>
            <span className="text-[13px] font-semibold text-ink-soft">{detail.page.status} · agent {detail.page.config.agentStatus}</span>
          </div>
          <p className="mt-0.5 text-[13.5px] text-ink-faint">{detail.page.pageUrl || detail.page.id}{detail.page.category ? ` · ${detail.page.category}` : ""}</p>

          {detail.page.enquiries && detail.page.enquiries.length > 0 && (
            <section className="mt-5 rounded-2xl border border-line bg-panel px-5 py-4 sm:px-6">
              <h3 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-faint">Service enquiries — custom design / domain / hosting</h3>
              <ul className="mt-2 divide-y divide-line">
                {detail.page.enquiries.map((e) => (
                  <li key={e.id} className="py-2.5 text-[14px]">
                    <span className="font-bold text-ink">{e.name}</span> <span className="text-ink-soft">· {e.phone} · needs: {e.need}</span>
                    {e.message && <span className="block text-[13.5px] text-ink-soft">“{e.message}”</span>}
                    <span className="block text-[12px] text-ink-faint">{new Date(e.createdAt).toLocaleString("en-GB", { timeZone: "Asia/Dhaka" })}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <div className="mt-5 grid gap-5 lg:grid-cols-2">
            <section className="rounded-2xl border border-line bg-panel px-5 py-4 sm:px-6">
              <h3 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-faint">Owner</h3>
              <dl className="mt-1 divide-y divide-line text-[14px]">
                <Fact k="Name" v={detail.owner?.name || "—"} />
                <Fact k="Email" v={detail.owner?.email || "—"} />
                <Fact k="Phone" v={detail.owner?.phone || "—"} />
                <Fact k="Joined" v={detail.owner?.createdAt ? new Date(detail.owner.createdAt).toLocaleDateString("en-GB", { timeZone: "Asia/Dhaka" }) : "—"} />
              </dl>
            </section>

            <section className="rounded-2xl border border-line bg-panel px-5 py-4 sm:px-6">
              <h3 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-faint">Connection truth</h3>
              <dl className="mt-1 divide-y divide-line text-[14px]">
                <Fact k="Facebook" v={detail.page.fbConnected ? "Connected through Facebook" : "NOT connected through Facebook"} />
                <Fact k="Marked state" v={detail.page.connectState} />
                <Fact k="Ownership" v={detail.page.fbConnected ? "Proven through Facebook" : "Not proven — no Facebook connect yet"} />
                <Fact k="Courier (Steadfast)" v={detail.page.courierConnected ? "Connected" : "Not connected"} />
                <Fact k="Usage" v={`${detail.usage.events} events · ${detail.usage.taps} taps · ${detail.usage.geminiCalls} AI replies · ${detail.usage.orders} orders (${bdt(detail.usage.orderValueBDT)})`} />
              </dl>
            </section>

            <section className="rounded-2xl border border-line bg-panel px-5 py-4 sm:px-6">
              <h3 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-faint">Subscription</h3>
              <dl className="mt-1 divide-y divide-line text-[14px]">
                <Fact k="Plan" v={detail.page.subscription?.plan || "—"} />
                <Fact k="Status" v={detail.page.subscription ? (detail.page.subscription.active ? "Active" : "ENDED — agent paused, shop closed, selling off") : "—"} />
                <Fact k="Ends" v={detail.page.subscription?.expiresAt ? new Date(detail.page.subscription.expiresAt).toLocaleDateString("en-GB", { timeZone: "Asia/Dhaka", day: "numeric", month: "long", year: "numeric" }) : "—"} />
                <Fact k="Days left" v={detail.page.subscription ? String(detail.page.subscription.daysLeft) : "—"} />
              </dl>
              <div className="mt-3 flex flex-wrap gap-2">
                <button disabled={subBusy} onClick={() => renewSub(14, "trial")} className="rounded-full border border-line px-3.5 py-1.5 text-[12.5px] font-bold text-ink transition hover:bg-mist disabled:opacity-50">+14 days trial</button>
                <button disabled={subBusy} onClick={() => renewSub(30, "monthly")} className="rounded-full border border-line px-3.5 py-1.5 text-[12.5px] font-bold text-ink transition hover:bg-mist disabled:opacity-50">+30 days monthly</button>
                <button disabled={subBusy} onClick={() => renewSub(365, "yearly")} className="rounded-full border border-line px-3.5 py-1.5 text-[12.5px] font-bold text-ink transition hover:bg-mist disabled:opacity-50">+365 days yearly</button>
                <button disabled={subBusy} onClick={endSub} className="rounded-full border border-bad px-3.5 py-1.5 text-[12.5px] font-bold text-bad transition hover:bg-bad/10 disabled:opacity-50">End now</button>
              </div>
              <p className="mt-2 text-[12.5px] leading-relaxed text-ink-faint">Added days stack onto the current end date when it is still in the future. Ending a subscription pauses the agent, closes the shop and stops selling — the owner keeps read access.</p>
            </section>

            <section className="rounded-2xl border border-line bg-panel px-5 py-4 sm:px-6">
              <h3 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-faint">Shop setup</h3>
              <dl className="mt-1 divide-y divide-line text-[14px]">
                <Fact k="Delivery inside / outside" v={`${bdt(detail.page.config.deliveryInside)} / ${bdt(detail.page.config.deliveryOutside)}`} />
                <Fact k="Delivery time" v={`${detail.page.config.deliveryEtaInside || "—"} / ${detail.page.config.deliveryEtaOutside || "—"}`} />
                <Fact k="Free delivery above" v={detail.page.config.freeDeliveryAbove ? bdt(detail.page.config.freeDeliveryAbove) : "Off"} />
                <Fact k="Minimum order" v={detail.page.config.minOrder ? bdt(detail.page.config.minOrder) : "None"} />
                <Fact k="bKash" v={detail.page.config.bkashNumber || "Not set"} />
                <Fact k="Discounts" v={detail.page.config.discountAllowed ? `Allowed up to ${detail.page.config.maxDiscountPct}% · ${detail.page.config.negotiationStyle || "fixed"}` : "Not allowed"} />
                <Fact k="Hours" v={detail.page.config.hours || "—"} />
                <Fact k="Voice" v={`${detail.page.config.tone} · ${detail.page.config.replyLength || "balanced"} · fallback ${detail.page.config.fallbackMode || "knowledge-only"}`} />
                <Fact k="Wholesale" v={detail.page.config.wholesaleEnabled ? `On · ${detail.page.config.wholesalePayment || "—"} · advance ${detail.page.config.wholesaleAdvancePct || 0}% · ${detail.page.config.wholesaleDeliveryTime || "—"}` : "Off"} />
                <Fact k="Return policy" v={detail.page.config.returnPolicy ? "Written" : "Not written"} />
              </dl>
            </section>

            <section className="rounded-2xl border border-line bg-panel px-5 py-4 sm:px-6">
              <h3 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-faint">Agent jobs</h3>
              <dl className="mt-1 divide-y divide-line text-[14px]">
                {Object.entries(detail.page.config.agentCapabilities || {}).map(([k, v]) => (
                  <Fact key={k} k={k} v={v ? "On" : "Off"} />
                ))}
                {Object.entries(detail.page.services || {}).map(([k, v]) => (
                  <Fact key={k} k={`service · ${k}`} v={v ? "On" : "Off"} />
                ))}
              </dl>
            </section>
          </div>

          <section className="mt-5 rounded-2xl border border-line bg-panel px-5 py-4 sm:px-6">
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-faint">Products ({detail.page.products.length})</h3>
            {detail.page.products.length === 0 ? (
              <p className="mt-2 text-[14px] text-ink-soft">No products taught yet.</p>
            ) : (
              <div className="mt-1 divide-y divide-line">
                {detail.page.products.map((p) => (
                  <div key={p.ID} className="flex flex-wrap items-baseline justify-between gap-2 py-2.5 text-[14px]">
                    <span className="font-semibold text-ink">{p.Name} <span className="font-normal text-ink-faint">· {[p.Size, p.Color].filter(Boolean).join(" · ")}</span></span>
                    <span className="tnum text-ink-soft">
                      {bdt(p.Price)}{p.OldPrice ? ` (was ${bdt(p.OldPrice)})` : ""} · stock {p.Stock}
                      {p.WholesalePrice ? ` · wholesale ${bdt(p.WholesalePrice)} ×${p.MOQ || 1}+` : ""}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>

          <div className="mt-5 grid gap-5 lg:grid-cols-2">
            <section className="rounded-2xl border border-line bg-panel px-5 py-4 sm:px-6">
              <h3 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-faint">Taught answers ({detail.page.examples.length})</h3>
              {detail.page.examples.length === 0 ? (
                <p className="mt-2 text-[14px] text-ink-soft">None taught yet.</p>
              ) : (
                <div className="mt-1 divide-y divide-line">
                  {detail.page.examples.map((ex, i) => (
                    <div key={i} className="py-2.5 text-[13.5px]">
                      <p className="font-semibold text-ink">{ex.Question} {ex.Topic ? <span className="font-normal text-ink-faint">· {ex.Topic}</span> : null}</p>
                      <p className="mt-0.5 text-ink-soft">{ex.Answer}</p>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="rounded-2xl border border-line bg-panel px-5 py-4 sm:px-6">
              <h3 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-faint">Orders ({detail.liveOrders.length})</h3>
              {detail.liveOrders.length === 0 ? (
                <p className="mt-2 text-[14px] text-ink-soft">No live orders yet.</p>
              ) : (
                <div className="mt-1 divide-y divide-line">
                  {detail.liveOrders.slice(0, 20).map((o) => (
                    <div key={o.orderId} className="flex flex-wrap items-baseline justify-between gap-2 py-2.5 text-[13.5px]">
                      <span className="font-semibold text-ink">{o.orderId} · {o.name} <span className="font-normal text-ink-faint">· {o.productId}</span></span>
                      <span className="tnum text-ink-soft">{bdt(o.total)} · {o.status}</span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>
      )}

      {/* ---------- OVERVIEW ---------- */}
      {!detail && tab === "overview" && (
        <>
          <section className="mt-6 rounded-2xl border border-line bg-panel">
            <div className="flex flex-wrap px-1 sm:px-3">
              {[
                { label: "Owners", value: totals.owners },
                { label: "Pages", value: totals.pages },
                { label: "Waiting approval", value: totals.pendingApplications },
                { label: "Orders (all time)", value: totals.liveOrders },
                { label: "Order value", value: undefined, text: bdt(totals.liveOrderValueBDT || 0) },
                { label: "AI replies", value: totals.messagesAnswered },
              ].map((s) => (
                <div key={s.label} className="min-w-[120px] flex-1 px-4 py-3.5 sm:px-5">
                  <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-faint">{s.label}</div>
                  <div className="tnum mt-1 text-[24px] font-extrabold leading-none text-navy-deep">{loading ? "…" : s.text ?? String(s.value ?? 0)}</div>
                </div>
              ))}
            </div>
          </section>
          <section className="mt-6 rounded-2xl border border-line bg-panel px-5 py-4 sm:px-6">
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-faint">Latest platform activity</h3>
            {activity.length === 0 ? (
              <p className="mt-2 text-[14px] text-ink-soft">Nothing yet.</p>
            ) : (
              <div className="mt-1 divide-y divide-line">
                {activity.map((a, i) => (
                  <div key={i} className="flex items-baseline justify-between gap-3 py-2.5 text-[13.5px]">
                    <span className="text-ink">{a.text} {a.pageName ? <span className="text-ink-faint">· {a.pageName}</span> : null}</span>
                    <span className="shrink-0 text-ink-faint">{a.time}</span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      )}

      {/* ---------- APPLICATIONS ---------- */}
      {!detail && tab === "applications" && (
        <section className="mt-6 rounded-2xl border border-line bg-panel">
          <div className="px-5 pt-5 sm:px-6">
            <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-faint">Applications</div>
          </div>
          {loading ? (
            <p className="px-5 pb-5 pt-2 text-[14px] text-ink-faint sm:px-6">Loading…</p>
          ) : apps.length === 0 ? (
            <p className="px-5 pb-5 pt-2 text-[14.5px] text-ink-soft sm:px-6">No applications yet.</p>
          ) : (
            <div className="mt-1 divide-y divide-line pb-2">
              {apps.map((a) => {
                const pg = pageRowById(a.pageId);
                const verified = pg ? pg.verified : true;
                return (
                  <div key={a.id} className="flex flex-wrap items-start justify-between gap-3 px-5 py-4 sm:px-6">
                    <div>
                      <div className="text-[15px] font-bold text-ink">{a.pageName} <span className="text-[12.5px] font-semibold text-ink-faint">· {a.status}</span></div>
                      <div className="mt-0.5 text-[13px] text-ink-soft">{a.name} · {a.email} · {a.category}</div>
                      <div className="text-[13px] text-ink-faint">{a.pageUrl}</div>
                      {pg && <div className="mt-1 text-[12.5px] text-ink-faint">{verified ? "Verified through Facebook" : "Not verified — waiting for the owner to connect through Facebook (that connection is the proof)"}</div>}
                    </div>
                    {a.status === "pending" && (
                      <div className="flex flex-none gap-2">
                        <button disabled={busyId === a.id || !verified} title={!verified ? "The owner must connect through Facebook first — that verifies the Page" : undefined} onClick={() => act(a.id, () => decideApplication(a.id, "approve"), "Approved")} className="rounded-[10px] bg-accent px-3.5 py-2 text-[13px] font-bold text-accent-ink hover:opacity-90 disabled:opacity-50">Approve</button>
                        <button disabled={busyId === a.id} onClick={() => act(a.id, () => decideApplication(a.id, "reject"), "Rejected")} className="rounded-[10px] border border-line px-3.5 py-2 text-[13px] font-bold text-bad hover:bg-mist disabled:opacity-50">Reject</button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* ---------- USERS ---------- */}
      {!detail && tab === "users" && (
        <section className="mt-6 rounded-2xl border border-line bg-panel">
          <div className="px-5 pt-5 sm:px-6">
            <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-faint">Every user ({users.length})</div>
          </div>
          {loading ? (
            <p className="px-5 pb-5 pt-2 text-[14px] text-ink-faint sm:px-6">Loading…</p>
          ) : (
            <div className="mt-1 divide-y divide-line pb-2">
              {users.map((u) => (
                <div key={u.id} className="px-5 py-4 sm:px-6">
                  <button className="flex w-full flex-wrap items-baseline justify-between gap-2 text-left" onClick={() => setOpenUser(openUser === u.id ? "" : u.id)}>
                    <span>
                      <span className="text-[15px] font-bold text-ink">{u.name}</span>
                      <span className="text-[13px] text-ink-faint"> · {u.email}{u.phone ? ` · ${u.phone}` : ""} · {u.role}</span>
                    </span>
                    <span className="tnum text-[13px] font-semibold text-ink-soft">{u.pages.length} page(s) · {u.orders} orders · {bdt(u.orderValueBDT)}</span>
                  </button>
                  {openUser === u.id && (
                    <div className="mt-2 divide-y divide-line rounded-[10px] bg-mist px-4">
                      {u.pages.length === 0 && <p className="py-3 text-[13.5px] text-ink-soft">No Pages yet.</p>}
                      {u.pages.map((p) => (
                        <button key={p.id} onClick={() => openPage(p.id)} className="flex w-full flex-wrap items-baseline justify-between gap-2 py-3 text-left">
                          <span className="text-[14px] font-semibold text-ink">{p.name} <span className="font-normal text-ink-faint">· {p.products} products</span></span>
                          <span className="text-[12.5px] font-semibold text-ink-soft">
                            {p.status} · {p.fbConnected ? "Facebook connected" : p.connectState} · {p.verified ? "verified" : "unverified"} · open →
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* ---------- PAGES ---------- */}
      {!detail && tab === "pages" && (
        <section className="mt-6 rounded-2xl border border-line bg-panel">
          <div className="px-5 pt-5 sm:px-6">
            <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-faint">All Pages ({pages.length}) — tap one to see everything its owner set up</div>
          </div>
          <div className="mt-1 divide-y divide-line pb-2">
            {pages.map((p) => (
              <button key={p.id} onClick={() => openPage(p.id)} className="flex w-full flex-wrap items-baseline justify-between gap-2 px-5 py-3.5 text-left hover:bg-mist sm:px-6">
                <span>
                  <span className="text-[14.5px] font-bold text-ink">{p.name}</span>
                  <span className="text-[13px] text-ink-faint"> · {p.ownerName} · {p.category || "—"} · {p.products} products</span>
                </span>
                <span className="text-[13px] font-semibold text-ink-soft">
                  {p.status}{p.verified ? "" : " · unverified"} · {p.connectState} · today {p.ordersToday} orders / {bdt(p.revenueToday)}
                </span>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
