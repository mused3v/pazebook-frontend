"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { clearSession, getSessionUser } from "@/api-service/interceptor";
import { useEffect, useState } from "react";

const TABS = [
  { href: "/owner", label: "Dashboard" },
  { href: "/owner/orders", label: "Orders" },
  { href: "/owner/activity", label: "Activity" },
  { href: "/owner/setup", label: "Page setup" },
  { href: "/owner/settings", label: "Settings" },
];

export default function OwnerNav() {
  const pathname = usePathname();
  const router = useRouter();
  const [name, setName] = useState("");

  useEffect(() => {
    const u = getSessionUser();
    if (u) setName(u.name || u.email);
  }, []);

  return (
    <div className="mb-5 flex flex-wrap items-center gap-2">
      <nav className="flex gap-1 rounded-full border border-line bg-panel p-1" aria-label="Owner">
        {TABS.map((t) => (
          <Link
            key={t.href}
            href={t.href}
            className={`rounded-full px-3.5 py-1.5 text-[13.5px] font-semibold transition-colors ${
              pathname === t.href ? "bg-mist text-navy-deep" : "text-ink-soft hover:text-ink"
            }`}
          >
            {t.label}
          </Link>
        ))}
      </nav>
      <div className="ml-auto flex items-center gap-3">
        {name && <span className="hidden text-[13px] text-ink-faint sm:block">{name}</span>}
        <button
          type="button"
          onClick={() => {
            clearSession();
            router.replace("/");
          }}
          className="text-[13.5px] font-semibold text-bad"
        >
          Log out
        </button>
      </div>
    </div>
  );
}
