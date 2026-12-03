/* Card background presets for the public shop (owner, 2026-12-03).
   One shared palette: the Website tab picks the shop-wide colour, the
   Products tab may override it per product, and ShopMain paints with
   it. 'default' keeps the theme panel colour, as before. Custom
   colours are light by design — cards with a custom background always
   carry dark text (see ShopMain). */
export const CARD_BG_OPTIONS: { key: string; name: string; hex: string | null }[] = [
  { key: "default", name: "Theme", hex: null },
  { key: "white", name: "White", hex: "#ffffff" },
  { key: "cream", name: "Cream", hex: "#faf1de" },
  { key: "mint", name: "Mint", hex: "#e6f3ea" },
  { key: "sky", name: "Sky", hex: "#e7f0fa" },
  { key: "rose", name: "Rose", hex: "#fbeeee" },
  { key: "sand", name: "Sand", hex: "#f1e8d8" },
  { key: "lilac", name: "Lilac", hex: "#eeeafd" },
];

export const CARD_BG_HEX: Record<string, string> = Object.fromEntries(
  CARD_BG_OPTIONS.filter((o) => o.hex).map((o) => [o.key, o.hex as string]),
);
