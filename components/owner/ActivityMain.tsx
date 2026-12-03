"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { fetchActivity, fetchPages, type PActivityItem, type PPage } from "@/api-service/api-service";
import { ApiError, clearSession } from "@/api-service/interceptor";
import OwnerNav from "./OwnerNav";

const KIND_STYLE: Record<string, { dot: string; label: string }> = {
  created: { dot: "bg-good", label: "Order" },
  status: { dot: "bg-accent", label: "Status" },
  note: { dot: "bg-warn", label: "Note" },
  tap: { dot: "bg-ink-faint", label: "Customer" },
  reply: { dot: "bg-navy", label: "Agent" },
};

function dayLabel(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Dhaka" });
  const yday = new Date(Date.now() - 86400000).toLocaleDateString("en-CA", { timeZone: "Asia/Dhaka" });
  const key = d.toLocaleDateString("en-CA", { timeZone: "Asia/Dhaka" });
  if (key === today) return "Today";
  if (key === yday) return "Yesterday";
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "long", timeZone: "Asia/Dhaka" });
}

function timeLabel(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleTimeString("en-GB", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Dhaka" });
}

export default function ActivityMain() {
  const [pages, setPages] = useState<PPage[]>([]);
  const [page, setPage] = useState<PPage | null>(null);
  const [items, setItems] = useState<PActivityItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const list = await fetchPages();
        setPages(list);
        if (list.length) setPage(list[0]);
      } catch (err) {
        if (err instanceof ApiError && err.status === 401) {
          clearSession();
          window.location.href = "/owner/login?next=/owner/activity";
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
      const a = await fetchActivity(page.id);
      if (alive) setItems(a);
    })();
    return () => {
      alive = false;
    };
  }, [page?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const groups: { day: string; items: PActivityItem[] }[] = [];
  for (const it of items) {
    const day = dayLabel(it.ts);
    const g = groups.find((x) => x.day === day);
    if (g) g.items.push(it);
    else groups.push({ day, items: [it] });
  }

  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 pb-28 sm:pb-16">
      <div className="pt-7">
        <h1 className="text-[22px] font-extrabold tracking-tight text-navy-deep sm:text-[26px]">Activity</h1>
        <p className="mt-0.5 text-[14px] text-ink-soft">Everything that happened on your Page — orders, the agent&apos;s work, and your own actions.</p>
      </div>
      <OwnerNav />

      {loading ? (
        <p className="mt-10 text-[14px] text-ink-soft">Loading…</p>
      ) : !page ? (
        <section className="mt-6 rounded-2xl border border-line bg-panel px-4 py-6 sm:px-6 sm:py-8">
          <h2 className="text-[18px] font-extrabold text-navy-deep">No Page yet</h2>
          <p className="mt-1.5 text-[14px] text-ink-soft">Apply for a Page Agent first — activity appears here once your Page exists.</p>
          <Link href="/apply" className="mt-4 inline-block rounded-[10px] bg-accent px-5 py-2.5 text-[14.5px] font-bold text-accent-ink hover:opacity-90">Start your Page Agent</Link>
        </section>
      ) : (
        <>
          {pages.length > 1 && (
            <div className="no-scrollbar flex min-w-0 max-w-full gap-1 overflow-x-auto rounded-full bg-mist p-1" role="tablist" aria-label="Your pages">
              {pages.map((p) => (
                <button key={p.id} role="tab" aria-selected={p.id === page.id} onClick={() => setPage(p)} className={`flex-none whitespace-nowrap rounded-full px-3.5 py-1.5 text-[13px] font-semibold transition-colors ${p.id === page.id ? "bg-panel text-ink" : "text-ink-soft hover:text-ink"}`}>
                  {p.name}
                </button>
              ))}
            </div>
          )}

          {items.length === 0 ? (
            <section className="mt-5 rounded-2xl border border-line bg-panel px-6 py-6">
              <p className="text-[14px] text-ink-soft">Nothing yet. When a customer taps a product, the agent answers, or an order lands, it shows here. Try the test chat in Page setup to see the first entries.</p>
            </section>
          ) : (
            groups.map((g) => (
              <section key={g.day} className="mt-5">
                <h2 className="text-[12px] font-semibold uppercase tracking-[0.08em] text-ink-faint">{g.day}</h2>
                <div className="mt-2 rounded-2xl border border-line bg-panel px-6 py-2">
                  <ul className="divide-y divide-line">
                    {g.items.map((it, i) => {
                      const s = KIND_STYLE[it.kind] || KIND_STYLE.tap;
                      return (
                        <li key={`${it.ts}-${i}`} className="flex items-baseline gap-3 py-3 text-[14px]">
                          <span className={`mt-1 h-2 w-2 shrink-0 translate-y-[-1px] rounded-full ${s.dot}`} aria-hidden />
                          <span className="w-16 shrink-0 text-[12px] font-semibold text-ink-faint">{s.label}</span>
                          <span className="min-w-0 flex-1 text-ink">{it.text}</span>
                          <span className="tnum shrink-0 text-[12.5px] text-ink-faint">{timeLabel(it.ts)}</span>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              </section>
            ))
          )}
        </>
      )}
    </div>
  );
}
