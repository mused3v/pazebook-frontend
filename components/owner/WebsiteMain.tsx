"use client";
import { useEffect, useState } from "react";
import { fetchPages, type PPage } from "@/api-service/api-service";
import OwnerNav from "./OwnerNav";
import WebsiteSettingsForm from "./ShopWebsite";

/* Website settings — the shop's type, look and delivery — as their
   OWN main tab (owner rule, 2026-12-03): they used to live inside
   the Settings page and the owner could not find them there. */
export default function WebsiteMain() {
  const [pages, setPages] = useState<PPage[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    fetchPages()
      .then((p) => {
        if (alive) setPages(p);
      })
      .catch(() => {
        if (alive) setPages([]);
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, []);

  return (
    <div className="mx-auto w-full max-w-[1240px] px-4 pb-28 sm:px-5 sm:pb-16">
      <div className="mt-6">
        <OwnerNav />
      </div>
      <h1 className="text-[26px] font-extrabold tracking-tight text-navy-deep sm:text-[30px]">Website</h1>
      <p className="mt-1 max-w-[560px] text-[14.5px] leading-relaxed text-ink-soft">
        Your public shop — its type, its look, and your delivery charges. Changes show on your shop as soon as you save.
      </p>

      <section className="mt-6 rounded-2xl border border-line bg-panel px-5 py-5 sm:px-6">
        <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-faint">Shop website</div>
        <h2 className="mt-1 text-[17px] font-extrabold text-navy-deep">Your shop&apos;s look &amp; delivery</h2>
        <div className="mt-4">
          {loading ? (
            <p className="text-[14px] text-ink-soft">Loading your pages…</p>
          ) : pages.length === 0 ? (
            <p className="text-[14px] text-ink-soft">No Pages yet.</p>
          ) : (
            <WebsiteSettingsForm pages={pages} />
          )}
        </div>
      </section>
    </div>
  );
}
