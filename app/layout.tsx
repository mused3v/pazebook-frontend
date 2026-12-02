import type { Metadata } from "next";
import { Geist } from "next/font/google";
import "./globals.css";
import Provider from "./provider";

/* Mobile speed (2026-12-01): ONE font family only. Geist Mono was loaded
   on every page but never used by any screen — phones paid its download
   and preload for nothing. Mono falls back to the system stack. */
const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Gomostha — AI Page Assistant for Facebook Pages",
  description:
    "Gomostha is the AI Page Assistant for Facebook Page owners: it sells, answers, confirms COD orders and tracks delivery while you monitor and approve from one calm dashboard.",
};



export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} antialiased`}
      >
        <Provider children={children} />
      </body>
    </html>
  );
}
