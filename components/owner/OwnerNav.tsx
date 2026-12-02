"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { clearSession, getSessionUser } from "@/api-service/interceptor";
import { useEffect, useState } from "react";

const TABS = [
  { href: "/owner", label: "Dashboard" },
  { href: "/owner/chat", label: "Chat" },
  { href: "/owner/orders", label: "Orders" },
  { href: "/owner/products", label: "Products" },
  { href: "/owner/activity", label: "Activity" },
  { href: "/owner/setup", label: "Page setup" },
  { href: "/owner/settings", label: "Settings" },
];

/* Desktop gets two more pills — Sell (POS) and Customers (CRM). The
   mobile bottom bar stays at seven thumb tabs; on phones those two
   live as entry cards on the Dashboard, Products and Orders screens. */
const DESKTOP_TABS = [
  { href: "/owner", label: "Dashboard" },
  { href: "/owner/chat", label: "Chat" },
  { href: "/owner/orders", label: "Orders" },
  { href: "/owner/products", label: "Products" },
  { href: "/owner/pos", label: "Sell" },
  { href: "/owner/customers", label: "Customers" },
  { href: "/owner/activity", label: "Activity" },
  { href: "/owner/setup", label: "Page setup" },
  { href: "/owner/settings", label: "Settings" },
];

/* Small stroke icons for the mobile tab bar — drawn, not emoji. */
const ICONS: Record<string, React.ReactNode> = {
  "/owner": (<><rect x="3.5" y="3.5" width="7" height="7" rx="1.5" /><rect x="13.5" y="3.5" width="7" height="7" rx="1.5" /><rect x="3.5" y="13.5" width="7" height="7" rx="1.5" /><rect x="13.5" y="13.5" width="7" height="7" rx="1.5" /></>),
  "/owner/chat": (<><path d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5c-1.3 0-2.6-.3-3.7-.8L3.5 20.5l1.3-5.3A8.5 8.5 0 1 1 21 11.5z" /><path d="M8 10.5h8M8 13.5h5" /></>),
  "/owner/orders": (<><path d="M6 3.5h12v17l-2-1.6-2 1.6-2-1.6L10 20.5l-2-1.6-2 1.6z" /><path d="M9 8.5h6M9 12h6" /></>),
  "/owner/products": (<><path d="M21 8.5v7a2 2 0 0 1-1 1.73l-7 4a2 2 0 0 1-2 0l-7-4A2 2 0 0 1 3 15.5v-7a2 2 0 0 1 1-1.73l7-4a2 2 0 0 1 2 0l7 4a2 2 0 0 1 1 1.73z" /><path d="m3.3 8.3 8.7 4.9 8.7-4.9M12 22V13" /></>),
  "/owner/activity": (<path d="M3 12h4l2.5-6 4 12 2.5-6h5" />),
  "/owner/setup": (<><path d="M5 7h9M18 7h1M5 12h3M12 12h7M5 17h11M20 17h-1" /><circle cx="16" cy="7" r="2" /><circle cx="10" cy="12" r="2" /><circle cx="18" cy="17" r="2" /></>),
  "/owner/settings": (<><circle cx="12" cy="12" r="3.2" /><path d="M12 2.8v3M12 18.2v3M2.8 12h3M18.2 12h3M5.2 5.2l2.1 2.1M16.7 16.7l2.1 2.1M18.8 5.2l-2.1 2.1M7.3 16.7l-2.1 2.1" /></>),
};

/* Navigation, two shapes (mobile-first pass, 2026-12-01):
   - Desktop (sm+): the pill bar in the page flow, Log out at its right.
   - Mobile: the pill bar disappears and a fixed BOTTOM TAB BAR takes
     over — the pattern every app a seller already uses (Facebook,
     Daraz) follows: five thumb-reachable tabs, icons + labels, active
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
      <div className="mb-5 hidden items-center gap-2 sm:flex">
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
        <div className="grid grid-cols-7">
          {TABS.map((t) => {
            const active = pathname === t.href;
            return (
              <Link
                key={t.href}
                href={t.href}
                aria-current={active ? "page" : undefined}
                className={`relative flex flex-col items-center gap-1 pb-2 pt-3 text-[10.5px] transition-colors ${
                  active ? "font-bold text-accent" : "font-semibold text-ink-faint"
                }`}
              >
                {/* Active tab carries a short accent rule at the bar's top edge */}
                <span className={`absolute inset-x-6 top-0 h-[2.5px] rounded-b-full bg-accent transition-opacity ${active ? "opacity-100" : "opacity-0"}`} aria-hidden />
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={active ? 2.1 : 1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  {ICONS[t.href]}
                </svg>
                {t.label}
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
