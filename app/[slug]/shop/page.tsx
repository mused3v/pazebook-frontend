import ShopMain from "@/components/shop/ShopMain";

/* A shop is per-Page runtime data — render it on demand, never prerender. */
export const instant = false;

export default async function ShopPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <ShopMain slug={slug} />;
}
