"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { clearSession, getSessionUser } from "@/api-service/interceptor";
import { useEffect, useState } from "react";
import GomosthaAi from "./GomosthaAi";

const TABS: { href: string; label: string; short?: string }[] = [
  { href: "/owner", label: "Dashboard", short: "Home" },
  { href: "/owner/orders", label: "Orders" },
  { href: "/owner/products", label: "Products" },
  { href: "/owner/website", label: "Website" },
  { href: "/owner/inbox", label: "Inbox" },
  { href: "/owner/setup", label: "Page setup", short: "Setup" },
  { href: "/owner/settings", label: "Settings" },
];

/* Desktop gets two more pills — Sell (POS) and Customers (CRM). The
   mobile bottom bar carries the seven everyday tabs; on phones Sell
   and Customers live as entry cards on the Dashboard, Products and
   Orders screens. Website settings are a main tab on both (owner
   rule, 2026-12-03 — they were buried inside Settings and he could
   not find them). */
const DESKTOP_TABS = [
  { href: "/owner", label: "Dashboard" },
  { href: "/owner/orders", label: "Orders" },
  { href: "/owner/products", label: "Products" },
  { href: "/owner/pos", label: "Sell" },
  { href: "/owner/inbox", label: "Inbox" },
  { href: "/owner/customers", label: "Customers" },
  { href: "/owner/activity", label: "Activity" },
  { href: "/owner/setup", label: "Page setup" },
  { href: "/owner/website", label: "Website" },
  { href: "/owner/settings", label: "Settings" },
];

/* Small stroke icons for the mobile tab bar — drawn, not emoji. */
const ICONS: Record<string, React.ReactNode> = {
  "/owner": (<><rect x="3.5" y="3.5" width="7" height="7" rx="1.5" /><rect x="13.5" y="3.5" width="7" height="7" rx="1.5" /><rect x="3.5" y="13.5" width="7" height="7" rx="1.5" /><rect x="13.5" y="13.5" width="7" height="7" rx="1.5" /></>),
  "/owner/orders": (<><path d="M6 3.5h12v17l-2-1.6-2 1.6-2-1.6L10 20.5l-2-1.6-2 1.6z" /><path d="M9 8.5h6M9 12h6" /></>),
  "/owner/products": (<><path d="M21 8.5v7a2 2 0 0 1-1 1.73l-7 4a2 2 0 0 1-2 0l-7-4A2 2 0 0 1 3 15.5v-7a2 2 0 0 1 1-1.73l7-4a2 2 0 0 1 2 0l7 4a2 2 0 0 1 1 1.73z" /><path d="m3.3 8.3 8.7 4.9 8.7-4.9M12 22V13" /></>),
  "/owner/website": (<><circle cx="12" cy="12" r="8.5" /><path d="M3.5 12h17M12 3.5c2.4 2.5 3.6 5.3 3.6 8.5s-1.2 6-3.6 8.5c-2.4-2.5-3.6-5.3-3.6-8.5s1.2-6 3.6-8.5z" /></>),
  "/owner/inbox": (<><path d="M4 5h16v11h-5l-2 3h-2l-2-3H4z" /><path d="M4 13h5l1.5 2h3L15 13h5" /></>),
  "/owner/setup": (<><path d="M5 7h9M18 7h1M5 12h3M12 12h7M5 17h11M20 17h-1" /><circle cx="16" cy="7" r="2" /><circle cx="10" cy="12" r="2" /><circle cx="18" cy="17" r="2" /></>),
  "/owner/settings": (<><circle cx="12" cy="12" r="3.2" /><path d="M12 2.8v3M12 18.2v3M2.8 12h3M18.2 12h3M5.2 5.2l2.1 2.1M16.7 16.7l2.1 2.1M18.8 5.2l-2.1 2.1M7.3 16.7l-2.1 2.1" /></>),
};

/* Navigation, two shapes (mobile-first pass, 2026-12-01):
   - Desktop (sm+): the pill bar in the page flow, Log out at its right.
   - Mobile: the pill bar disappears and a fixed BOTTOM TAB BAR takes
     over — the pattern every app a seller already uses (Facebook,
     Daraz) follows: seven thumb-reachable tabs, icons + labels, active
     tab lit. Log out on mobile lives in Settings. */
export default function OwnerNav() {
  const pathname = usePathname();
  const router = useRouter();
  const [name, setName] = useState("");

  useEffect(() => {
    const u = getSessionUser();
    if (u) setName(u.name || u.email);
  }, []);

  return (
    <>
      {/* Desktop / tablet bar */}
      <div className="mb-5 hidden max-w-full items-center gap-2 overflow-hidden sm:flex">
        <nav className="no-scrollbar flex min-w-0 gap-1 overflow-x-auto rounded-full border border-line bg-panel p-1" aria-label="Owner">
          {DESKTOP_TABS.map((t) => (
            <Link
              key={t.href}
              href={t.href}
              className={`flex-none whitespace-nowrap rounded-full px-3.5 py-1.5 text-[13.5px] font-semibold transition-colors ${
                pathname === t.href ? "bg-mist text-navy-deep" : "text-ink-soft hover:text-ink"
              }`}
            >
              {t.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex flex-none items-center gap-3 pl-1">
          {name && <span className="hidden text-[13px] text-ink-faint lg:block">{name}</span>}
          <button
            type="button"
            onClick={() => {
              clearSession();
              router.replace("/");
            }}
            className="whitespace-nowrap text-[13.5px] font-semibold text-bad"
          >
            Log out
          </button>
        </div>
      </div>

      {/* Mobile bottom tab bar */}
      <nav
        className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-panel/95 pb-[env(safe-area-inset-bottom)] backdrop-blur sm:hidden"
        aria-label="Owner"
      >
        <div className="flex w-full">
          {TABS.map((t) => {
            const active = pathname === t.href;
            return (
              <Link
                key={t.href}
                href={t.href}
                aria-current={active ? "page" : undefined}
                className={`relative flex min-w-0 flex-1 flex-col items-center gap-0.5 px-0.5 pb-2 pt-2.5 text-[10px] leading-none transition-colors ${
                  active ? "font-bold text-accent" : "font-semibold text-ink-faint"
                }`}
              >
                {/* Active tab carries a short accent rule at the bar's top edge */}
                <span className={`absolute inset-x-3 top-0 h-[2.5px] rounded-b-full bg-accent transition-opacity ${active ? "opacity-100" : "opacity-0"}`} aria-hidden />
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={active ? 2.1 : 1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  {ICONS[t.href]}
                </svg>
                <span className="max-w-full truncate px-0.5">{t.short || t.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>

      {/* The gomostha ai overlay rides on every owner screen (it is
          mounted here because OwnerNav is). No Chat tab any more. */}
      <GomosthaAi />
    </>
  );
}
