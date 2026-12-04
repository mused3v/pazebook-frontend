"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { changePassword, fetchPages, fetchUsage, type PPage, type PUsage } from "@/api-service/api-service";
import { ApiError, clearSession, getSessionUser, getToken, type SessionUser } from "@/api-service/interceptor";
import OwnerNav from "./OwnerNav";

function UsageRow({ page }: { page: PPage }) {
  const [usage, setUsage] = useState<PUsage | null>(null);
  useEffect(() => {
    fetchUsage(page.id).then(setUsage);
  }, [page.id]);
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-3 px-5 py-4 sm:px-6">
      <div>
        <div className="text-[15px] font-bold text-ink">{page.name}</div>
        <div className="mt-0.5 text-[13px] text-ink-faint">{page.status || "—"} · {page.products.length} products · {page.examples.length} taught answers</div>
      </div>
      <div className="tnum text-[13.5px] text-ink-soft">
        {usage ? `${usage.orders} orders · BDT ${usage.orderValueBDT.toLocaleString("en-US")} · ${usage.taps} taps · ${usage.geminiCalls} AI replies` : "Loading…"}
      </div>
    </div>
  );
}

export default function SettingsMain() {
  const router = useRouter();
  const [user, setUser] = useState<SessionUser | null>(null);
  const [pages, setPages] = useState<PPage[]>([]);
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!getToken()) {
      router.replace("/owner/login?next=/owner/settings");
      return;
    }
    setUser(getSessionUser());
    fetchPages().then(setPages).catch(() => setPages([]));
  }, [router]);

  async function submitPassword(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await changePassword(current, next);
      toast.success("Password changed");
      setCurrent("");
      setNext("");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not change the password.");
    } finally {
      setBusy(false);
    }
  }

  const inputCls =
    "w-full rounded-[10px] border border-line bg-panel px-3.5 py-2.5 text-[16px] text-ink sm:text-[15px] outline-none transition-colors placeholder:text-ink-faint focus:border-accent";

  return (
    <div className="mx-auto w-full max-w-[1240px] px-4 pb-28 sm:px-5 sm:pb-16">
      <div className="mt-6">
        <OwnerNav />
      </div>
      <h1 className="text-[26px] font-extrabold tracking-tight text-navy-deep sm:text-[30px]">Settings</h1>

      {/* Profile — hairline rows in one panel */}
      <section className="mt-6 rounded-2xl border border-line bg-panel">
        <div className="px-5 pt-5 sm:px-6">
          <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-faint">Profile</div>
        </div>
        <div className="mt-1 divide-y divide-line pb-2">
          <div className="flex items-baseline justify-between gap-4 px-5 py-3.5 sm:px-6">
            <span className="text-[13.5px] text-ink-faint">Name</span>
            <span className="text-[14.5px] font-bold text-ink">{user?.name || "—"}</span>
          </div>
          <div className="flex items-baseline justify-between gap-4 px-5 py-3.5 sm:px-6">
            <span className="text-[13.5px] text-ink-faint">Email</span>
            <span className="text-[14.5px] font-bold text-ink">{user?.email || "—"}</span>
          </div>
          <div className="flex items-baseline justify-between gap-4 px-5 py-3.5 sm:px-6">
            <span className="text-[13.5px] text-ink-faint">Session</span>
            <span className="text-[14.5px] font-bold text-ink">Signed in for 7 days</span>
          </div>
        </div>
      </section>

      {/* Subscription — one per Page; the owner always sees where they stand */}
      <section className="mt-6 rounded-2xl border border-line bg-panel px-5 py-5 sm:px-6">
        <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-faint">Subscription</div>
        <h2 className="mt-1 text-[17px] font-extrabold text-navy-deep">Your plan</h2>
        {pages.length === 0 ? (
          <p className="mt-3 text-[14px] text-ink-soft">No Page yet.</p>
        ) : (
          <ul className="mt-2 divide-y divide-line">
            {pages.map((p) => {
              const sub = p.subscription;
              const ends = sub?.expiresAt ? new Date(sub.expiresAt).toLocaleDateString("en-GB", { timeZone: "Asia/Dhaka", day: "numeric", month: "long", year: "numeric" }) : null;
              return (
                <li key={p.id} className="flex flex-wrap items-baseline gap-x-3 gap-y-1 py-3">
                  <span className="text-[14.5px] font-bold text-ink">{p.name}</span>
                  {sub ? (
                    <>
                      <span className={`rounded-full px-2.5 py-0.5 text-[11.5px] font-bold ${sub.active ? "bg-good/10 text-good" : "bg-bad/10 text-bad"}`}>
                        {sub.active ? (sub.plan === "trial" ? "Free trial" : "Active") : "Ended"}
                      </span>
                      <span className="text-[13px] text-ink-soft">
                        {sub.active ? `${sub.daysLeft} day${sub.daysLeft === 1 ? "" : "s"} left${ends ? ` · ends ${ends}` : ""}` : ends ? `Ended on ${ends}` : "Ended"}
                      </span>
                    </>
                  ) : (
                    <span className="text-[13px] text-ink-soft">—</span>
                  )}
                </li>
              );
            })}
          </ul>
        )}
        <p className="mt-3 max-w-[62ch] text-[13px] leading-relaxed text-ink-faint">
          When a subscription ends, that Page&apos;s agent pauses, its shop closes and selling stops — you can
          still see everything. To renew, message us at <span className="font-semibold text-ink-soft">info@gomostha.com</span>.
        </p>
      </section>

      {/* Security */}
      <section className="mt-6 rounded-2xl border border-line bg-panel px-5 py-5 sm:px-6">
        <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-faint">Security</div>
        <h2 className="mt-1 text-[17px] font-extrabold text-navy-deep">Change password</h2>
        <form onSubmit={submitPassword} className="mt-4 grid max-w-[560px] gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="cur" className="mb-1.5 block text-[12.5px] font-semibold text-ink-soft">Current password</label>
            <input id="cur" type="password" required value={current} onChange={(e) => setCurrent(e.target.value)} className={inputCls} />
          </div>
          <div>
            <label htmlFor="new" className="mb-1.5 block text-[12.5px] font-semibold text-ink-soft">New password</label>
            <input id="new" type="password" required minLength={6} value={next} onChange={(e) => setNext(e.target.value)} className={inputCls} />
          </div>
          <div>
            <button type="submit" disabled={busy} className="rounded-[10px] bg-accent px-5 py-2.5 text-[14.5px] font-bold text-accent-ink transition-opacity hover:opacity-90 disabled:opacity-50">
              {busy ? "Changing…" : "Change password"}
            </button>
          </div>
        </form>
      </section>

      {/* Log out — mobile only (on desktop it sits in the top bar) */}
      <section className="mt-6 rounded-2xl border border-line bg-panel px-5 py-4 sm:hidden">
        <button
          type="button"
          onClick={() => {
            clearSession();
            router.replace("/");
          }}
          className="w-full py-1 text-left text-[15px] font-bold text-bad"
        >
          Log out
        </button>
      </section>

      {/* Your data — usage per Page */}
      <section className="mt-6 rounded-2xl border border-line bg-panel">
        <div className="px-5 pt-5 sm:px-6">
          <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-faint">Your data</div>
          <h2 className="mt-1 text-[17px] font-extrabold text-navy-deep">Usage by Page</h2>
        </div>
        <div className="mt-1 divide-y divide-line pb-2">
          {pages.length === 0 ? (
            <p className="px-5 py-4 text-[14px] text-ink-soft sm:px-6">No Pages yet.</p>
          ) : (
            pages.map((p) => <UsageRow key={p.id} page={p} />)
          )}
        </div>
      </section>
    </div>
  );
}
