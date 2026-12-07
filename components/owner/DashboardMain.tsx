"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import {
  approveMarketingDraft,
  fetchMarketingAdvice,
  fetchMarketingDrafts,
  fetchOrders,
  fetchPages,
  fetchServices,
  fetchUsage,
  patchPageConfig,
  rejectMarketingDraft,
  toggleService,
  type PMarketingDraft,
  type POrder,
  type PPage,
  type PService,
  type PUsage,
} from "@/api-service/api-service";
import { ApiError, clearSession, getSessionUser, type SessionUser } from "@/api-service/interceptor";
import OwnerNav from "./OwnerNav";

const bdt = (n: number) => `BDT ${Math.round(n || 0).toLocaleString("en-US")}`;

function greetingNow(): string {
  const h = Number(new Intl.DateTimeFormat("en-GB", { hour: "numeric", hour12: false, timeZone: "Asia/Dhaka" }).format(new Date()));
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

export default function DashboardMain() {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [greeting, setGreeting] = useState("Welcome");
  const [pages, setPages] = useState<PPage[]>([]);
  const [page, setPage] = useState<PPage | null>(null);
  const [usage, setUsage] = useState<PUsage | null>(null);
  const [orders, setOrders] = useState<POrder[]>([]);
  const [services, setServices] = useState<PService[]>([]);
  const [loading, setLoading] = useState(true);
  const [pauseBusy, setPauseBusy] = useState(false);
  const [toggling, setToggling] = useState<string>("");

  useEffect(() => {
    setUser(getSessionUser());
    setGreeting(greetingNow());
    (async () => {
      try {
        const [list, catalog] = await Promise.all([fetchPages(), fetchServices()]);
        setPages(list);
        setServices(catalog);
        if (list.length) setPage(list[0]);
      } catch (err) {
        if (err instanceof ApiError && err.status === 401) {
          clearSession();
          window.location.href = "/owner/login?next=/owner";
          return;
        }
        toast.error("Could not load your pages. Please refresh.");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const [drafts, setDrafts] = useState<PMarketingDraft[]>([]);
  const [draftBusy, setDraftBusy] = useState("");
  const [advice, setAdvice] = useState("");
  const [adviceBusy, setAdviceBusy] = useState(false);

  useEffect(() => {
    if (!page) return;
    let alive = true;
    (async () => {
      const [u, o] = await Promise.all([fetchUsage(page.id), fetchOrders(page.id)]);
      if (!alive) return;
      setUsage(u);
      setOrders(o);
      setAdvice("");
      fetchMarketingDrafts(page.id).then((d) => { if (alive) setDrafts(d); }).catch(() => {});
    })();
    return () => {
      alive = false;
    };
  }, [page?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  async function decideDraft(d: PMarketingDraft, ok: boolean) {
    if (!page || draftBusy) return;
    setDraftBusy(d.id);
    try {
      const next = ok ? await approveMarketingDraft(page.id, d.id) : await rejectMarketingDraft(page.id, d.id);
      setDrafts(next);
      toast.success(ok ? "Reply sent to the commenter." : "Draft rejected.");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not do that. Please try again.");
    } finally {
      setDraftBusy("");
    }
  }

  async function loadAdvice() {
    if (!page || adviceBusy) return;
    setAdviceBusy(true);
    try {
      setAdvice(await fetchMarketingAdvice(page.id));
    } catch {
      toast.error("The advisor could not think right now. Please try again.");
    } finally {
      setAdviceBusy(false);
    }
  }

  async function togglePause() {
    if (!page) return;
    const next = page.config.agentStatus === "paused" ? "active" : "paused";
    setPauseBusy(true);
    try {
      const updated = await patchPageConfig(page.id, { agentStatus: next });
      setPage(updated);
      setPages((ps) => ps.map((p) => (p.id === updated.id ? updated : p)));
      toast.success(next === "paused" ? "Agent paused" : "Agent is live again");
    } catch {
      toast.error("Could not change the agent. Please try again.");
    } finally {
      setPauseBusy(false);
    }
  }

  async function onServiceToggle(svc: PService) {
    if (!page) return;
    const next = !page.services[svc.id];
    setToggling(svc.id);
    try {
      const map = await toggleService(page.id, svc.id, next);
      const updated = { ...page, services: map };
      setPage(updated);
      setPages((ps) => ps.map((p) => (p.id === updated.id ? updated : p)));
    } catch {
      toast.error("Could not change that job. Please try again.");
    } finally {
      setToggling("");
    }
  }

  const cfg = page?.config;
  const status = cfg?.agentStatus || "off";
  const setupReady = Boolean(page && page.products.length > 0);
  const pendingApproval = page?.status === "pending";
  const unverified = page ? page.verified === false : false;
  const lowStock = page ? page.products.filter((p) => (p.Stock ?? 0) <= 2) : [];

  /* Setup progress — every state read from the real Page, never invented. */
  const caps = cfg?.agentCapabilities || {};
  const steps = page
    ? [
        { label: "Connect your Page through Facebook", done: Boolean(page.fbConnected) },
        { label: "Teach it your shop", done: page.products.length > 0 },
        { label: "Choose its jobs", done: Boolean(caps.orders || caps.cod || caps.delivery || caps.posts || caps.report) || Object.values(page.services || {}).some(Boolean) },
        { label: "Test it as a customer", done: (usage?.events ?? 0) > 0 },
        { label: "Go live", done: status === "active" },
      ]
    : [];
  const stepsDone = steps.filter((s) => s.done).length;
  const setupPct = steps.length ? Math.round((stepsDone / steps.length) * 100) : 0;
  const setupComplete = steps.length > 0 && stepsDone === steps.length;

  const needs: { text: string; action: string }[] = [];
  if (page && pendingApproval) needs.push({ text: "Your Page is waiting for approval — the agent cannot go live until it is approved.", action: "See setup" });
  if (page && unverified) needs.push({ text: `Prove this Page is yours — paste code ${page.verifyCode || ""} into your Page's About section.`, action: "How to verify" });
  for (const p of lowStock) needs.push({ text: `${p.Name} is low on stock (${p.Stock ?? 0} left).`, action: "Update stock" });

  const statusDot = status === "active" ? "bg-good" : status === "paused" ? "bg-warn" : "bg-ink-faint";
  const statusLine =
    status === "active"
      ? "Your agent is live and answering customers."
      : status === "paused"
        ? "Your agent is paused. Customers get no reply while it is paused."
        : "Your agent is off. Finish setup, then turn it on.";

  const stats: [string, string][] = usage
    ? [
        ["Orders", String(usage.orders)],
        ["Sales", bdt(usage.orderValueBDT)],
        ["Customer taps", String(usage.taps)],
        ["AI replies", String(usage.geminiCalls)],
      ]
    : [
        ["Orders", "—"],
        ["Sales", "—"],
        ["Customer taps", "—"],
        ["AI replies", "—"],
      ];

  const productName = (id: string) => page?.products.find((p) => p.ID === id)?.Name || id;

  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 pb-28 sm:pb-16">
      <div className="pt-7">
        <h1 className="text-[22px] font-extrabold tracking-tight text-navy-deep sm:text-[26px]">
          {greeting}{user?.name ? `, ${user.name.split(" ")[0]}` : ""}
        </h1>
        <p className="mt-0.5 text-[14px] text-ink-soft">Here is what your Page Agent did, and what needs you.</p>
      </div>

      <OwnerNav />

      {loading ? (
        <p className="mt-10 text-[14px] text-ink-soft">Loading your pages…</p>
      ) : !page ? (
        <section className="mt-6 rounded-2xl border border-line bg-panel px-4 py-6 sm:px-6 sm:py-8">
          <h2 className="text-[18px] font-extrabold text-navy-deep">No Page yet</h2>
          <p className="mt-1.5 max-w-[52ch] text-[14px] leading-relaxed text-ink-soft">
            Your account has no Facebook Page attached. Apply for a Page Agent and your
            dashboard will fill in here.
          </p>
          <Link href="/apply" className="mt-4 inline-block rounded-[10px] bg-accent px-5 py-2.5 text-[14.5px] font-bold text-accent-ink hover:opacity-90">
            Start your Page Agent
          </Link>
        </section>
      ) : (
        <>
          {pages.length > 1 && (
            <div className="no-scrollbar mt-5 flex max-w-full gap-1 overflow-x-auto rounded-full bg-mist p-1" role="tablist" aria-label="Your pages">
              {pages.map((p) => (
                <button
                  key={p.id}
                  role="tab"
                  aria-selected={p.id === page.id}
                  onClick={() => setPage(p)}
                  className={`flex-none whitespace-nowrap rounded-full px-3.5 py-1.5 text-[13px] font-semibold transition-colors ${p.id === page.id ? "bg-panel text-ink" : "text-ink-soft hover:text-ink"}`}
                >
                  {p.name}
                </button>
              ))}
            </div>
          )}

          {/* Facebook connection lost (owner rule, 2026-12-07): the
              server live-checks the Page token against Facebook on
              login — never trusts the stored status. When Facebook
              rejects the token, the agent is auto-paused and the
              owner is warned here, with the reconnect door. */}
          {page.fbConnection?.state === "disconnected" && (
            <section className="mt-5 rounded-2xl border border-bad bg-panel px-4 py-4 sm:px-5" role="alert">
              <h2 className="text-[15.5px] font-extrabold text-bad">Facebook connection lost — your agent is paused</h2>
              <p className="mt-1 max-w-[68ch] text-[13.5px] leading-relaxed text-ink-soft">
                Facebook no longer accepts the connection for {page.name} — this can happen after a Facebook
                password change or security check. Your agent cannot receive or send messages until you
                reconnect. Reconnecting takes one approval on Facebook, and your agent switches back on by itself.
              </p>
              <Link href="/owner/setup" className="mt-3 inline-block rounded-[10px] bg-accent px-5 py-2.5 text-[14.5px] font-bold text-accent-ink hover:opacity-90">
                Reconnect with Facebook
              </Link>
            </section>
          )}

          {/* Subscription state (owner, 2026-12-04): an ended plan
              pauses the agent, closes the shop and stops selling —
              the owner is told plainly, here first. */}
          {page.subscription && !page.subscription.active && (
            <section className="mt-5 rounded-2xl border border-bad bg-panel px-4 py-4 sm:px-5" role="alert">
              <h2 className="text-[15.5px] font-extrabold text-bad">Your subscription has ended</h2>
              <p className="mt-1 max-w-[68ch] text-[13.5px] leading-relaxed text-ink-soft">
                Your agent is paused, your shop is closed and selling is off for {page.name}. You can still see
                all your orders, messages and activity. To switch everything back on, renew — message us at{" "}
                <span className="font-semibold text-ink">info@gomostha.com</span> and we will restart it as soon
                as your payment reaches us.
              </p>
            </section>
          )}
          {page.subscription && page.subscription.active && page.subscription.daysLeft <= 3 && (
            <section className="mt-5 rounded-2xl border border-warn bg-panel px-4 py-4 sm:px-5">
              <h2 className="text-[15.5px] font-extrabold text-warn">
                Your {page.subscription.plan === "trial" ? "free trial" : "subscription"} ends in {page.subscription.daysLeft} day{page.subscription.daysLeft === 1 ? "" : "s"}
              </h2>
              <p className="mt-1 max-w-[68ch] text-[13.5px] leading-relaxed text-ink-soft">
                Renew before it ends so your agent and your shop never stop. Message us at{" "}
                <span className="font-semibold text-ink">info@gomostha.com</span> to renew {page.name}.
              </p>
            </section>
          )}

          {/* Status + numbers */}
          <section className="mt-5 rounded-2xl border border-line bg-panel">
            <div className="px-4 pt-4 sm:px-6 sm:pt-5">
              <div className="flex items-center gap-2.5">
                {page.picture && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={page.picture} alt="" className="h-9 w-9 flex-none rounded-full object-cover ring-1 ring-line" />
                )}
                <span className={`h-2.5 w-2.5 flex-none rounded-full ${statusDot}`} aria-hidden />
                <h2 className="min-w-0 truncate text-[17px] font-extrabold text-navy-deep">{page.name}</h2>
                <span className="ml-auto flex flex-none items-center gap-3">
                  <button
                    onClick={togglePause}
                    disabled={pauseBusy || (status !== "paused" && !setupReady)}
                    className="rounded-[10px] border border-line px-4 py-2 text-[13.5px] font-bold text-ink transition-colors hover:border-ink-faint disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {pauseBusy ? "Working…" : status === "paused" ? "Resume agent" : "Pause agent"}
                  </button>
                </span>
              </div>
              <p className="mt-1.5 text-[13.5px] leading-relaxed text-ink-soft">{statusLine}</p>
              {!setupReady && <p className="mt-1 text-[12.5px] text-ink-faint">Add a product in Page setup to go live — the button wakes up then.</p>}
            </div>
            <div className="mt-4 grid grid-cols-2 border-t border-line md:grid-cols-4">
              {stats.map(([label, value], i) => (
                <div key={label} className={`px-4 py-3.5 sm:px-6 sm:py-4 ${i > 0 ? "border-l border-line" : ""} ${i >= 2 ? "max-md:border-t max-md:border-line" : ""} ${i === 2 ? "max-md:border-l-0" : ""}`}>
                  <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-faint">{label}</div>
                  <div className="tnum mt-0.5 text-[24px] font-extrabold text-navy-deep">{value}</div>
                </div>
              ))}
            </div>
          </section>

          {/* Owner chat entry — opens the gomostha ai overlay */}
          <button type="button" onClick={() => window.dispatchEvent(new CustomEvent("gomostha-ai:open"))} className="mt-5 flex w-full items-center gap-3 rounded-2xl border border-line bg-panel px-4 py-3.5 text-left transition-colors hover:bg-mist sm:px-6">
            <span className="flex h-9 w-9 flex-none items-center justify-center rounded-full bg-accent/10 text-accent">
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5c-1.3 0-2.6-.3-3.7-.8L3.5 20.5l1.3-5.3A8.5 8.5 0 1 1 21 11.5z" /><path d="M8 10.5h8M8 13.5h5" /></svg>
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[14.5px] font-bold text-navy-deep">Talk to your gomostha</span>
              <span className="block text-[13px] text-ink-soft">Ask "ajke koto sell holo?" — or add a product by sending a photo.</span>
            </span>
            <span className="flex-none text-ink-faint" aria-hidden>→</span>
          </button>

          {/* Sell + Customers entries — the two desktop-pill screens
              that mobile reaches from here */}
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <Link href="/owner/pos" className="flex items-center gap-3 rounded-2xl border border-line bg-panel px-4 py-3.5 transition-colors hover:bg-mist sm:px-6">
              <span className="flex h-9 w-9 flex-none items-center justify-center rounded-full bg-accent/10 text-accent">
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M6 3.5h12v17l-2-1.6-2 1.6-2-1.6L10 20.5l-2-1.6-2 1.6z" /><path d="M9 8.5h6M9 12h6" /></svg>
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[14.5px] font-bold text-navy-deep">Sell — point of sale</span>
                <span className="block text-[13px] text-ink-soft">Counter and phone sales, basket and invoice.</span>
              </span>
              <span className="flex-none text-ink-faint" aria-hidden>→</span>
            </Link>
            <Link href="/owner/customers" className="flex items-center gap-3 rounded-2xl border border-line bg-panel px-4 py-3.5 transition-colors hover:bg-mist sm:px-6">
              <span className="flex h-9 w-9 flex-none items-center justify-center rounded-full bg-accent/10 text-accent">
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="9" cy="8" r="3.5" /><path d="M3.5 19.5c.6-3 2.8-4.5 5.5-4.5s4.9 1.5 5.5 4.5M16 5.5a3.5 3.5 0 0 1 0 6.5M17.5 15.3c1.7.6 2.7 1.9 3 4.2" /></svg>
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[14.5px] font-bold text-navy-deep">Your customers</span>
                <span className="block text-[13px] text-ink-soft">Repeat buyers, top spenders, flagged phones.</span>
              </span>
              <span className="flex-none text-ink-faint" aria-hidden>→</span>
            </Link>
          </div>

          {/* Setup progress — only while setup is unfinished */}
          {!setupComplete && (
            <section className="mt-5 rounded-2xl border border-line bg-panel px-4 py-4 sm:px-6 sm:py-5">
              <div className="flex flex-wrap items-baseline gap-3">
                <h2 className="text-[16px] font-extrabold text-navy-deep">Finish setting up {page.name}</h2>
                <span className="tnum text-[13px] font-semibold text-ink-soft">{setupPct}% done</span>
                <Link href="/owner/setup" className="ml-auto rounded-[10px] bg-accent px-4 py-2 text-[13.5px] font-bold text-accent-ink hover:opacity-90">
                  Continue setup
                </Link>
              </div>
              <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-mist">
                <div className="h-full rounded-full bg-accent transition-all" style={{ width: `${setupPct}%` }} />
              </div>
              <ul className="mt-2 divide-y divide-line">
                {steps.map((s, i) => (
                  <li key={s.label} className="flex items-center gap-3 py-2.5 text-[14px]">
                    <span className={`flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-bold ${s.done ? "bg-accent text-accent-ink" : "border border-line text-ink-faint"}`}>
                      {s.done ? "✓" : i + 1}
                    </span>
                    <span className={s.done ? "text-ink-soft line-through decoration-line" : "font-semibold text-ink"}>{s.label}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* Needs you */}
          <section className="mt-5 rounded-2xl border border-line bg-panel px-4 py-4 sm:px-6 sm:py-5">
            <h2 className="text-[16px] font-extrabold text-navy-deep">Needs you</h2>
            {needs.length === 0 ? (
              <p className="mt-2 text-[14px] text-ink-soft">Nothing needs you right now. Your agent is handling the Page.</p>
            ) : (
              <ul className="mt-1 divide-y divide-line">
                {needs.map((n) => (
                  <li key={n.text} className="flex flex-wrap items-center gap-3 py-3">
                    <span className="h-2 w-2 shrink-0 rounded-full bg-warn" aria-hidden />
                    <span className="min-w-0 flex-1 text-[14px] text-ink">{n.text}</span>
                    <Link href="/owner/setup" className="text-[13.5px] font-bold text-accent">{n.action} →</Link>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Marketing advisor — drafts wait for the owner's tap */}
          <section className="mt-5 rounded-2xl border border-line bg-panel px-4 py-4 sm:px-6 sm:py-5">
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="text-[16px] font-extrabold text-navy-deep">Marketing advisor</h2>
              <button type="button" onClick={loadAdvice} disabled={adviceBusy} className="ml-auto rounded-full bg-accent px-4 py-2 text-[13px] font-bold text-white transition hover:opacity-90 disabled:opacity-50">
                {adviceBusy ? "Thinking…" : "Get today's marketing plan"}
              </button>
            </div>
            <p className="mt-0.5 text-[13px] text-ink-soft">
              {page.services?.marketing
                ? "Every comment on your Page gets a unique reply draft here — nothing is sent until you approve it."
                : "Turn on the Marketing job (in Agent jobs below) and every comment on your Page will get a unique reply draft here, waiting for your approval. The daily plan works either way."}
            </p>
            {drafts.filter((d) => d.status === "pending").length > 0 && (
              <ul className="mt-3 space-y-3">
                {drafts.filter((d) => d.status === "pending").map((d) => (
                  <li key={d.id} className="rounded-[14px] border border-line px-3.5 py-3">
                    <p className="text-[13px] text-ink-soft"><span className="font-bold text-ink">{d.commenterName}</span> commented: <span className="italic">“{d.commentText || "(no text)"}”</span></p>
                    <p className="mt-1.5 text-[14px] leading-relaxed text-ink">{d.draftText}</p>
                    <div className="mt-2.5 flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-mist px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-ink-soft">Angle: {d.angle}</span>
                      <span className="ml-auto flex gap-2">
                        <button type="button" disabled={draftBusy === d.id} onClick={() => decideDraft(d, false)} className="rounded-full border border-line px-3.5 py-1.5 text-[12.5px] font-bold text-ink-soft transition hover:bg-mist disabled:opacity-50">Reject</button>
                        <button type="button" disabled={draftBusy === d.id} onClick={() => decideDraft(d, true)} className="rounded-full bg-accent px-3.5 py-1.5 text-[12.5px] font-bold text-white transition hover:opacity-90 disabled:opacity-50">{draftBusy === d.id ? "Working…" : "Approve & send"}</button>
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
            {advice && (
              <div className="mt-4 rounded-[14px] bg-mist px-4 py-3.5">
                <p className="whitespace-pre-wrap text-[14px] leading-relaxed text-ink">{advice}</p>
              </div>
            )}
          </section>

          <div className="mt-5 grid gap-5 lg:grid-cols-2">
            {/* Agent jobs */}
            <section className="rounded-2xl border border-line bg-panel px-4 py-4 sm:px-6 sm:py-5">
              <h2 className="text-[16px] font-extrabold text-navy-deep">Agent jobs</h2>
              <p className="mt-0.5 text-[13px] text-ink-soft">Turn a job on and the agent starts doing it for this Page.</p>
              {services.length === 0 ? (
                <p className="mt-3 text-[14px] text-ink-soft">Jobs could not load right now.</p>
              ) : (
                <ul className="mt-2 divide-y divide-line">
                  {services.map((svc) => {
                    const on = Boolean(page.services[svc.id]);
                    return (
                      <li key={svc.id} className="flex items-center gap-3 py-3">
                        <span className="min-w-0 flex-1">
                          <span className="block text-[14px] font-semibold text-ink">{svc.name}</span>
                          <span className="block truncate text-[12.5px] text-ink-soft">{svc.blurb}</span>
                        </span>
                        <button
                          role="switch"
                          aria-checked={on}
                          aria-label={svc.name}
                          disabled={toggling === svc.id}
                          onClick={() => onServiceToggle(svc)}
                          className={`relative h-6 w-11 shrink-0 rounded-full transition-colors disabled:opacity-50 ${on ? "bg-accent" : "bg-line"}`}
                        >
                          <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-all ${on ? "left-[22px]" : "left-0.5"}`} />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>

            {/* What the agent knows */}
            <section className="rounded-2xl border border-line bg-panel px-4 py-4 sm:px-6 sm:py-5">
              <div className="flex items-baseline gap-3">
                <h2 className="text-[16px] font-extrabold text-navy-deep">What your agent knows</h2>
                <Link href="/owner/setup" className="ml-auto text-[13.5px] font-bold text-accent">Teach it more →</Link>
              </div>
              <dl className="mt-2 divide-y divide-line text-[14px]">
                <div className="flex items-baseline justify-between gap-4 py-2.5">
                  <dt className="text-ink-soft">Products</dt>
                  <dd className="tnum font-semibold text-ink">{page.products.length} taught</dd>
                </div>
                <div className="flex items-baseline justify-between gap-4 py-2.5">
                  <dt className="text-ink-soft">Answers you taught</dt>
                  <dd className="tnum font-semibold text-ink">{page.examples.length}</dd>
                </div>
                <div className="flex items-baseline justify-between gap-4 py-2.5">
                  <dt className="text-ink-soft">Delivery charge</dt>
                  <dd className="tnum font-semibold text-ink">{bdt(cfg?.deliveryInside || 0)} inside · {bdt(cfg?.deliveryOutside || 0)} outside</dd>
                </div>
                <div className="flex items-baseline justify-between gap-4 py-2.5">
                  <dt className="text-ink-soft">Voice</dt>
                  <dd className="font-semibold capitalize text-ink">{cfg?.tone || "friendly"} · {cfg?.replyLength || "balanced"} replies</dd>
                </div>
                <div className="flex items-baseline justify-between gap-4 py-2.5">
                  <dt className="text-ink-soft">Shop hours</dt>
                  <dd className="font-semibold text-ink">{cfg?.hours || "Not set"}</dd>
                </div>
                <div className="flex items-baseline justify-between gap-4 py-2.5">
                  <dt className="text-ink-soft">bKash number</dt>
                  <dd className="tnum font-semibold text-ink">{cfg?.bkashNumber || "Not set"}</dd>
                </div>
              </dl>
            </section>
          </div>

          {/* Recent orders */}
          <section className="mt-5 rounded-2xl border border-line bg-panel px-4 py-4 sm:px-6 sm:py-5">
            <h2 className="text-[16px] font-extrabold text-navy-deep">Recent orders</h2>
            {orders.length === 0 ? (
              <p className="mt-2 text-[14px] text-ink-soft">
                No orders yet. When a customer orders through the agent, it appears here.
                Try the test chat in Page setup to see one happen.
              </p>
            ) : (
              <ul className="mt-1 divide-y divide-line">
                {orders.slice(0, 8).map((o) => (
                  <li key={o.orderId} className="flex flex-wrap items-baseline gap-x-4 gap-y-0.5 py-3 text-[14px]">
                    <span className="font-semibold text-ink">{productName(o.productId)}{o.qty > 1 ? ` × ${o.qty}` : ""}</span>
                    <span className="text-ink-soft">{o.name} · {o.orderId}</span>
                    <span className="ml-auto flex items-baseline gap-4">
                      <span className="capitalize text-ink-soft">{o.status}</span>
                      <span className="tnum font-bold text-ink">{bdt(o.total)}</span>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </div>
  );
}
