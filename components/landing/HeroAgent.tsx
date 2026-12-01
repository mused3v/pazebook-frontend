"use client";

import { useEffect, useRef, useState } from "react";

/* "Gomosto at work" — the living half of the hero (owner's brief
   2026-12-01: the landing felt like a dead body; make it alive,
   interactive and professional, like the reference template's
   character visual — an AI avatar called Gomosto, busy with your
   Page as your assistant). Built as a product scene, not a cartoon:
   the Gomosto avatar (the three-bars mark) working a real chat —
   a customer asks, the agent answers with a product, an order is
   confirmed — with its current job cycling in the status line and
   small job cards floating at different depths. Pointer parallax
   over the hero sways the layers gently; everything slows to still
   for reduced-motion visitors. All sample data, clearly the same
   sample shop as the demonstration below. */

const STATUSES = [
  "Answering a customer in Messenger",
  "Confirming a cash-on-delivery order",
  "Preparing a courier booking",
  "Drafting your daily report",
];

function GomostoMark({ size = 44 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" role="img" aria-label="Gomosto avatar">
      <rect width="48" height="48" rx="13" fill="var(--navy-deep)" />
      <rect x="12" y="14" width="24" height="5.5" rx="2.75" fill="#ffffff" />
      <rect x="15" y="21.5" width="21" height="5.5" rx="2.75" fill="#ffffff" opacity="0.85" />
      <rect x="12" y="29" width="24" height="5.5" rx="2.75" fill="#ffffff" opacity="0.7" />
    </svg>
  );
}

function TypingDots() {
  return (
    <span className="inline-flex items-center gap-1" aria-hidden>
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className="hero-dot h-[5px] w-[5px] rounded-full bg-ink-faint"
          style={{ animationDelay: `${i * 0.18}s` }}
        />
      ))}
    </span>
  );
}

export default function HeroAgent() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [statusIdx, setStatusIdx] = useState(0);

  /* Cycle the agent's current job. */
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setStatusIdx((i) => (i + 1) % STATUSES.length), 3400);
    return () => clearInterval(t);
  }, []);

  /* Pointer parallax: layers carry data-depth; the whole scene sways
     a few pixels toward the pointer over the hero section. */
  useEffect(() => {
    const wrap = wrapRef.current;
    const host = wrap?.closest("section");
    if (!wrap || !host) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!window.matchMedia("(pointer: fine)").matches) return;
    let raf = 0;
    const onMove = (e: PointerEvent) => {
      const r = host.getBoundingClientRect();
      const dx = (e.clientX - r.left) / r.width - 0.5;
      const dy = (e.clientY - r.top) / r.height - 0.5;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        wrap.querySelectorAll<HTMLElement>("[data-depth]").forEach((el) => {
          const d = parseFloat(el.dataset.depth || "0");
          el.style.transform = `translate3d(${(-dx * d).toFixed(1)}px, ${(-dy * d).toFixed(1)}px, 0)`;
        });
      });
    };
    host.addEventListener("pointermove", onMove);
    return () => {
      host.removeEventListener("pointermove", onMove);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div ref={wrapRef} className="relative mx-auto w-full max-w-[520px]" aria-label="Illustration: the Gomosto agent answering a customer and confirming an order">
      {/* Floating job card — top right: a new order */}
      <div data-depth="14" className="absolute -top-3 right-0 z-20 sm:-right-3">
        <div className="hero-float rounded-[12px] border border-line bg-panel px-3.5 py-2.5 shadow-[0_10px_30px_-12px_rgba(15,33,66,0.25)]">
          <div className="text-[10.5px] font-semibold uppercase tracking-[0.07em] text-ink-faint">New order</div>
          <div className="mt-0.5 text-[13px] font-bold text-ink">Jamdani Saree · ৳4,850</div>
          <div className="text-[11.5px] font-semibold text-good">Confirmed by customer ✓</div>
        </div>
      </div>

      {/* Floating job card — bottom left: the report */}
      <div data-depth="22" className="absolute -bottom-4 left-0 z-20 sm:-left-4">
        <div className="hero-float rounded-[12px] border border-line bg-panel px-3.5 py-2.5 shadow-[0_10px_30px_-12px_rgba(15,33,66,0.25)]" style={{ animationDelay: "1.4s" }}>
          <div className="text-[10.5px] font-semibold uppercase tracking-[0.07em] text-ink-faint">Daily report</div>
          <div className="mt-0.5 text-[13px] font-bold text-ink">Ready for your review</div>
          <div className="text-[11.5px] text-ink-soft">Orders · sales · open questions</div>
        </div>
      </div>

      {/* Main panel — the agent at work in a chat */}
      <div data-depth="6" className="relative z-10">
        <div className="overflow-hidden rounded-[18px] border border-line bg-panel shadow-[0_24px_50px_-24px_rgba(15,33,66,0.35)]">
          {/* Agent header */}
          <div className="flex items-center gap-3 border-b border-line px-4 py-3">
            <span className="relative flex-none">
              <GomostoMark size={40} />
              <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-panel bg-good" aria-hidden />
            </span>
            <div className="min-w-0">
              <div className="text-[14px] font-extrabold text-navy-deep">Gomosto</div>
              <div className="truncate text-[12px] text-ink-soft" aria-live="polite">
                <span className="font-semibold text-good">Working now · </span>
                {STATUSES[statusIdx]}
              </div>
            </div>
            <span className="ml-auto flex-none rounded-full border border-line px-2.5 py-1 text-[11px] font-semibold text-ink-soft">Your Page assistant</span>
          </div>

          {/* Chat */}
          <div className="space-y-3 px-4 py-4">
            <div className="max-w-[80%] rounded-[12px] rounded-tl-[4px] bg-mist px-3.5 py-2.5 text-[13px] leading-relaxed text-ink">
              Assalamu Alaikum! Jamdani saree tar price koto? Delivery hobe to?
            </div>
            <div className="ml-auto max-w-[88%] rounded-[12px] rounded-tr-[4px] border border-line px-3.5 py-2.5">
              <div className="text-[13px] leading-relaxed text-ink">
                Walaikum Assalam! Jamdani Saree — <span className="font-bold">৳4,850</span>{" "}
                <span className="text-ink-faint line-through">৳5,600</span>. Delivery charge ৳60, cash on delivery.
              </div>
              <div className="mt-2.5 flex items-center gap-2.5 rounded-[10px] bg-mist px-3 py-2">
                <span className="flex h-9 w-9 flex-none items-center justify-center rounded-[8px] bg-navy-deep text-[14px] font-black text-white">J</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[12.5px] font-bold text-ink">Jamdani Saree</span>
                  <span className="block text-[11.5px] text-ink-soft">Maroon · Teal · Black — only 4 left</span>
                </span>
                <span className="flex-none rounded-[8px] bg-accent px-2.5 py-1.5 text-[11.5px] font-bold text-accent-ink">Order</span>
              </div>
            </div>
            <div className="flex items-center gap-2 text-[12px] text-ink-soft">
              <TypingDots />
              <span>Customer is confirming the order…</span>
            </div>
          </div>

          {/* Footer strip */}
          <div className="flex items-center justify-between border-t border-line px-4 py-2.5 text-[11.5px] text-ink-faint">
            <span>Sample shop · Sari House</span>
            <span className="font-semibold text-ink-soft">You approve the big things</span>
          </div>
        </div>
      </div>
    </div>
  );
}
