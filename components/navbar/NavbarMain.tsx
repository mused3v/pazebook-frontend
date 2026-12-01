"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useTheme } from "next-themes";
import { getSessionUser } from "@/api-service/interceptor";

const LINKS = [
  { href: "/#services", label: "Services" },
  { href: "/#how", label: "How it works" },
  { href: "/pricing", label: "Pricing" },
];

export default function NavbarMain() {
  const pathname = usePathname();
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [signedIn, setSignedIn] = useState(false);

  useEffect(() => {
    setMounted(true);
    setSignedIn(Boolean(getSessionUser()));
  }, [pathname]);

  const linkCls = (href: string) =>
    `rounded-full px-3 py-1.5 text-[14px] transition-colors ${
      pathname === href ? "bg-mist font-semibold text-navy-deep" : "text-ink-soft hover:text-ink"
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-panel/90 backdrop-blur">
      <div className="mx-auto flex h-[64px] w-full max-w-[1240px] items-center gap-2 px-4 sm:gap-3 sm:px-5">
        <Link href="/" className="flex items-center gap-2.5" aria-label="Pazebook home">
          <span className="flex h-8 w-8 flex-none items-center justify-center rounded-[9px] bg-accent text-[16px] font-black text-accent-ink" aria-hidden>
            p
          </span>
          <span className="text-[17px] font-extrabold tracking-tight text-navy-deep sm:text-[19px]">pazebook</span>
        </Link>
        <nav className="ml-3 hidden items-center gap-1 md:flex" aria-label="Main">
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} className={linkCls(l.href)}>
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2 sm:gap-3">
          <button
            type="button"
            aria-label="Switch theme"
            onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-line text-ink-soft transition-colors hover:text-ink"
          >
            {mounted && resolvedTheme === "dark" ? (
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></svg>
            ) : (
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" /></svg>
            )}
          </button>
          {signedIn && (
            <Link href="/owner" className="hidden text-[14px] font-semibold text-ink-soft hover:text-ink sm:block">
              My dashboard
            </Link>
          )}
          <Link
            href="/apply"
            className={`whitespace-nowrap rounded-[10px] bg-accent px-3 py-2 text-[13px] font-bold text-accent-ink transition-opacity hover:opacity-90 sm:px-3.5 sm:text-[14px] ${signedIn ? "hidden sm:inline-block" : ""}`}
          >
            Start your Page Agent
          </Link>
        </div>
      </div>
    </header>
  );
}
