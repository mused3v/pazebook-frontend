"use client";
import { Toaster } from "react-hot-toast";
import { ThemeProvider } from "next-themes";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

// internal components
import Navbar from "@/components/navbar/NavbarMain";


type Props = {
    children?: React.ReactNode;
};

/* A public shop is the OWNER's own storefront — the gomostha navbar
   never sits on it (owner rule, 2026-12-03). Two signals: the shop
   path (/<page>/shop) and a shop subdomain (<page>.gomostha.com,
   whose browser path stays "/" because the proxy rewrites inside). */
const RESERVED_SUBS = ["www", "app", "mail", "api", "admin"];
function useIsShopSurface(): boolean {
    const pathname = usePathname();
    const [shopHost, setShopHost] = useState(false);
    useEffect(() => {
        const h = window.location.hostname.toLowerCase();
        if (h.endsWith(".gomostha.com")) {
            const sub = h.slice(0, -".gomostha.com".length);
            if (sub && !sub.includes(".") && !RESERVED_SUBS.includes(sub)) setShopHost(true);
        }
    }, []);
    return shopHost || /\/[^/]+\/shop\/?$/.test(pathname || "");
}

export default function Provider({ children }: Props) {
    const isShop = useIsShopSurface();

    return (
        <ThemeProvider attribute="class" defaultTheme="dark">

            <Toaster
                position="bottom-right"
                reverseOrder={false}
                gutter={8}
                toastOptions={{
                    duration: 4000,
                    style: {
                        background: '#FFFFFF',
                        color: '#333333',
                        boxShadow: '0 4px 12px rgba(0, 0, 0, 0.1)',
                        borderRadius: '8px',
                        padding: '12px 16px',
                    },
                }}
            />
            <div className="w-full h-dvh flex flex-col overflow-hidden bg-background text-ink transition-colors duration-200">
                {!isShop && <Navbar />}
                <main className="grow overflow-y-auto overflow-x-clip">{children}</main>
            </div>

        </ThemeProvider>
    );
}