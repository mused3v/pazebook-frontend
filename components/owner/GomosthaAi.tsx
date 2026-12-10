"use client";
import { useEffect, useState } from "react";
import { getSessionUser } from "@/api-service/interceptor";
import OwnerChatBody from "./OwnerChatMain";

/* gomostha ai — the floating chat overlay (owner's order, 2026-12-03,
   shaped after the MuseTrade Concierge widget he shared): a pill
   button rides on every owner screen; one tap opens the chat panel
   right there — no separate Chat tab, no page change. Other screens
   open it by firing the "gomostha-ai:open" window event. The chat
   itself is OwnerChatBody; this file is only the shell. It renders
   nothing for a logged-out visitor, and the chat API itself refuses
   anyone without the owner's login token. */
export default function GomosthaAi() {
  const [open, setOpen] = useState(false);
  const [started, setStarted] = useState(false);
  const [loggedIn, setLoggedIn] = useState(false);

  useEffect(() => {
    setLoggedIn(!!getSessionUser());
    const openIt = () => {
      setLoggedIn(!!getSessionUser());
      setStarted(true);
      setOpen(true);
    };
    window.addEventListener("gomostha-ai:open", openIt);
    return () => window.removeEventListener("gomostha-ai:open", openIt);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open ]);

  if (!loggedIn) return null;

  return (
    <>
      {/* Floating button */}
      {!open && (
        <button
          type="button"
          onClick={() => { setStarted(true); setOpen(true); }}
          aria-label="Open gomostha ai chat"
          className="fixed bottom-[5.75rem] right-4 z-50 flex items-center gap-2.5 rounded-full border border-line bg-panel py-2 pl-2 pr-4 shadow-[0_10px_36px_rgba(12,46,27,0.28)] transition-transform hover:scale-[1.03] sm:bottom-6 sm:right-6"
        >
          <span className="relative flex-none">
            <img src="/gomostha-logo.svg" alt="" className="h-8 w-8 rounded-full" />
            <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-panel bg-good" aria-hidden />
          </span>
          <span className="text-[14.5px] font-extrabold tracking-tight text-navy-deep">gomostha ai</span>
        </button>
      )}

      {/* Chat panel — kept mounted after first open so the
          conversation survives closing and reopening. */}
      {started && (
        <section
          aria-label="gomostha ai chat"
          className={`fixed inset-x-3 bottom-[5.75rem] z-50 flex h-[min(700px,74dvh)] flex-col overflow-hidden rounded-2xl border border-line bg-panel shadow-[0_18px_50px_rgba(12,46,27,0.32)] sm:inset-x-auto sm:bottom-6 sm:right-6 sm:h-[min(660px,84vh)] sm:w-[400px] ${open ? "" : "hidden"}`}
        >
          <header className="flex flex-none items-center gap-2.5 border-b border-line px-4 py-3">
            <img src="/gomostha-logo.svg" alt="" className="h-8 w-8 flex-none rounded-full" />
            <span className="min-w-0 flex-1">
              <span className="block text-[15px] font-extrabold leading-tight tracking-tight text-navy-deep">gomostha ai</span>
              <span className="block text-[12px] leading-tight text-ink-faint">Your page assistant — ask anything</span>
            </span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close chat"
              className="flex h-8 w-8 flex-none items-center justify-center rounded-full text-ink-soft transition-colors hover:bg-mist hover:text-ink"
            >
              <svg viewBox="0 0 24 24" className="h-4.5 w-4.5" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg>
            </button>
          </header>
          <div className="min-h-0 flex-1">
            <OwnerChatBody />
          </div>
        </section>
      )}
    </>
  );
}
