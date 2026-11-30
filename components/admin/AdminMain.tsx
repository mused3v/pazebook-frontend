"use client";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import { decideApplication, fetchAdminApplications, fetchAdminPages, verifyPageAdmin, type PApplication, type PPage } from "@/api-service/api-service";
import { ApiError, clearSession, getSessionUser, getToken } from "@/api-service/interceptor";

export default function AdminMain() {
  const router = useRouter();
  const [apps, setApps] = useState<PApplication[]>([]);
  const [pages, setPages] = useState<PPage[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState("");

  const load = useCallback(async () => {
    const [a, p] = await Promise.all([fetchAdminApplications(), fetchAdminPages()]);
    setApps(a);
    setPages(p);
  }, []);

  useEffect(() => {
    const u = getSessionUser();
    if (!getToken() || u?.role !== "admin") {
      router.replace("/owner/login");
      return;
    }
    load()
      .catch(() => toast.error("Could not load the admin view."))
      .finally(() => setLoading(false));
  }, [router, load]);

  const pageById = (id?: string) => pages.find((p) => p.id === id);
  const pending = apps.filter((a) => a.status === "pending");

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

  return (
    <div className="mx-auto w-full max-w-[1240px] px-4 pb-16 sm:px-5">
      <div className="mt-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-faint">Admin</div>
          <h1 className="mt-1 text-[26px] font-extrabold tracking-tight text-navy-deep sm:text-[30px]">Platform control</h1>
        </div>
        <button type="button" onClick={() => { clearSession(); router.replace("/"); }} className="text-[13.5px] font-semibold text-bad">Log out</button>
      </div>

      {/* Numbers: one panel, hairline divided */}
      <section className="mt-6 rounded-2xl border border-line bg-panel">
        <div className="flex flex-wrap px-1 sm:px-3">
          {[
            { label: "Pages", value: String(pages.length) },
            { label: "Active", value: String(pages.filter((p) => p.status === "active").length) },
            { label: "Waiting approval", value: String(pending.length) },
            { label: "Unverified", value: String(pages.filter((p) => p.verified === false).length) },
          ].map((s) => (
            <div key={s.label} className="min-w-[120px] flex-1 px-4 py-3.5 first:pl-0 sm:px-5">
              <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-faint">{s.label}</div>
              <div className="tnum mt-1 text-[24px] font-extrabold leading-none text-navy-deep">{loading ? "…" : s.value}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Applications */}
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
              const pg = pageById(a.pageId);
              const verified = pg?.verified !== false;
              return (
                <div key={a.id} className="flex flex-wrap items-start justify-between gap-3 px-5 py-4 sm:px-6">
                  <div>
                    <div className="text-[15px] font-bold text-ink">{a.pageName} <span className="text-[12.5px] font-semibold text-ink-faint">· {a.status}</span></div>
                    <div className="mt-0.5 text-[13px] text-ink-soft">{a.name} · {a.email} · {a.category}</div>
                    <div className="text-[13px] text-ink-faint">{a.pageUrl}</div>
                    {pg && (
                      <div className="mt-1 text-[12.5px] text-ink-faint">
                        {verified ? "Ownership verified" : `Not verified — code ${pg.verifyCode || ""}`}
                      </div>
                    )}
                  </div>
                  {a.status === "pending" && (
                    <div className="flex flex-none gap-2">
                      {pg && !verified && (
                        <button disabled={busyId === a.id} onClick={() => act(a.id, () => verifyPageAdmin(pg.id), "Marked verified")}
                          className="rounded-[10px] border border-line px-3.5 py-2 text-[13px] font-bold text-ink transition-colors hover:bg-mist disabled:opacity-50">
                          Mark verified
                        </button>
                      )}
                      <button disabled={busyId === a.id || !verified} onClick={() => act(a.id, () => decideApplication(a.id, "approve"), "Approved")}
                        className="rounded-[10px] bg-accent px-3.5 py-2 text-[13px] font-bold text-accent-ink transition-opacity hover:opacity-90 disabled:opacity-50">
                        Approve
                      </button>
                      <button disabled={busyId === a.id} onClick={() => act(a.id, () => decideApplication(a.id, "reject"), "Rejected")}
                        className="rounded-[10px] border border-line px-3.5 py-2 text-[13px] font-bold text-bad transition-colors hover:bg-mist disabled:opacity-50">
                        Reject
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* All Pages */}
      <section className="mt-6 rounded-2xl border border-line bg-panel">
        <div className="px-5 pt-5 sm:px-6">
          <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-faint">All Pages</div>
        </div>
        <div className="mt-1 divide-y divide-line pb-2">
          {pages.map((p) => (
            <div key={p.id} className="flex items-baseline justify-between gap-4 px-5 py-3.5 sm:px-6">
              <div>
                <span className="text-[14.5px] font-bold text-ink">{p.name}</span>
                <span className="text-[13px] text-ink-faint"> · {p.category || "—"} · {p.products.length} products</span>
              </div>
              <span className="text-[13px] font-semibold text-ink-soft">{p.status || "—"}{p.verified === false ? " · unverified" : ""}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
