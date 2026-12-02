"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { fetchOrders, fetchPage, type POrder, type PPage } from "@/api-service/api-service";

const bdt = (n: number) => `BDT ${Math.round(n || 0).toLocaleString("en-US")}`;

/** Printable invoice for one order. The invoice number is the order
 *  number — one series for agent orders and direct sales alike. */
export default function InvoiceMain() {
  const params = useSearchParams();
  const pageId = params.get("page") || "";
  const orderId = params.get("order") || "";
  const [page, setPage] = useState<PPage | null>(null);
  const [order, setOrder] = useState<POrder | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "missing">("loading");

  useEffect(() => {
    (async () => {
      if (!pageId || !orderId) {
        setState("missing");
        return;
      }
      try {
        const [p, os] = await Promise.all([fetchPage(pageId), fetchOrders(pageId)]);
        const o = os.find((x) => x.orderId === orderId);
        if (!o) {
          setState("missing");
          return;
        }
        setPage(p);
        setOrder(o);
        setState("ready");
      } catch {
        setState("missing");
      }
    })();
  }, [pageId, orderId]);

  if (state === "loading") return <div className="mx-auto max-w-[760px] px-4 py-16 text-[14px] text-ink-soft">Loading invoice…</div>;
  if (state === "missing" || !page || !order) {
    return (
      <div className="mx-auto max-w-[760px] px-4 py-16">
        <p className="text-[15px] text-ink">That invoice could not be found.</p>
        <Link href="/owner/orders" className="mt-3 inline-block text-[14px] font-bold text-accent">← Back to Orders</Link>
      </div>
    );
  }

  const product = page.products.find((p) => p.ID === order.productId);
  const unitPrice = product?.Price ?? Math.max(0, order.total - (order.deliveryCharge || 0)) / Math.max(1, order.qty);
  const itemsTotal = unitPrice * order.qty;
  const delivery = order.deliveryCharge !== undefined ? order.deliveryCharge : Math.max(0, order.total - itemsTotal);
  const date = new Date(order.date).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Dhaka" });

  return (
    <div className="mx-auto w-full max-w-[760px] px-4 pb-16">
      <div className="flex items-center gap-3 pt-6 print:hidden">
        <Link href="/owner/orders" className="text-[14px] font-bold text-accent">← Orders</Link>
        <button onClick={() => window.print()} className="ml-auto rounded-[10px] bg-accent px-5 py-2.5 text-[14.5px] font-bold text-accent-ink hover:opacity-90">
          Print / Save PDF
        </button>
      </div>

      <section id="invoice-sheet" className="mt-5 rounded-2xl border border-line bg-panel px-7 py-7 print:border-none print:px-0">
        <div className="flex flex-wrap items-start gap-3">
          <div>
            <div className="text-[22px] font-extrabold tracking-tight text-navy-deep">{page.name}</div>
            <div className="text-[13px] text-ink-soft">{page.pageUrl || ""}</div>
          </div>
          <div className="ml-auto text-right">
            <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-faint">Invoice</div>
            <div className="tnum text-[18px] font-extrabold text-navy-deep">{order.orderId}</div>
            <div className="text-[13px] text-ink-soft">{date}</div>
          </div>
        </div>

        <div className="mt-6 border-t border-line pt-4">
          <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-faint">Bill to</div>
          <div className="mt-1 text-[15px] font-semibold text-ink">{order.name}</div>
          <div className="tnum text-[14px] text-ink-soft">{order.phone}</div>
          <div className="text-[14px] text-ink-soft">{order.address || ""}</div>
        </div>

        <table className="mt-6 w-full text-[14px]">
          <thead>
            <tr className="border-b border-line text-left text-[11px] uppercase tracking-[0.08em] text-ink-faint">
              <th className="py-2 font-semibold">Item</th>
              <th className="py-2 text-right font-semibold">Price</th>
              <th className="py-2 text-right font-semibold">Qty</th>
              <th className="py-2 text-right font-semibold">Amount</th>
            </tr>
          </thead>
          <tbody>
            {order.items && order.items.length ? (
              order.items.map((it, i) => (
                <tr key={i} className="border-b border-line">
                  <td className="py-3">
                    <span className="font-semibold text-ink">{it.name}</span>
                    {[it.size, it.color].filter(Boolean).length > 0 && <span className="text-ink-soft"> — {[it.size, it.color].filter(Boolean).join(" · ")}</span>}
                  </td>
                  <td className="tnum py-3 text-right text-ink">{bdt(it.price)}</td>
                  <td className="tnum py-3 text-right text-ink">{it.qty}</td>
                  <td className="tnum py-3 text-right font-semibold text-ink">{bdt(it.price * it.qty)}</td>
                </tr>
              ))
            ) : (
              <tr className="border-b border-line">
                <td className="py-3">
                  <span className="font-semibold text-ink">{product?.Name || order.productId}</span>
                  {[order.size, order.color].filter(Boolean).length > 0 && <span className="text-ink-soft"> — {[order.size, order.color].filter(Boolean).join(" · ")}</span>}
                </td>
                <td className="tnum py-3 text-right text-ink">{bdt(unitPrice)}</td>
                <td className="tnum py-3 text-right text-ink">{order.qty}</td>
                <td className="tnum py-3 text-right font-semibold text-ink">{bdt(itemsTotal)}</td>
              </tr>
            )}
            {order.discount ? (
              <tr className="border-b border-line">
                <td className="py-3 text-ink-soft">Discount</td>
                <td />
                <td />
                <td className="tnum py-3 text-right text-ink">−{bdt(order.discount)}</td>
              </tr>
            ) : null}
            <tr className="border-b border-line">
              <td className="py-3 text-ink-soft">Delivery charge</td>
              <td />
              <td />
              <td className="tnum py-3 text-right text-ink">{bdt(delivery)}</td>
            </tr>
            <tr>
              <td className="py-3 text-[15px] font-extrabold text-navy-deep">Total</td>
              <td />
              <td />
              <td className="tnum py-3 text-right text-[15px] font-extrabold text-navy-deep">{bdt(order.total)}</td>
            </tr>
          </tbody>
        </table>

        <div className="mt-5 rounded-[10px] bg-mist px-4 py-3 text-[14px] print:bg-transparent print:px-0">
          {order.paid ? (
            <span className="font-semibold text-good">Paid in full{order.paymentMethod ? ` by ${order.paymentMethod === "bkash" ? "bKash" : "cash"}` : ""}. Thank you!</span>
          ) : order.source === "pos" ? (
            <span className="text-ink"><strong>Payment due:</strong> <span className="tnum font-bold">{bdt(order.total)}</span> is still to be paid.</span>
          ) : (
            <span className="text-ink"><strong>Cash on delivery:</strong> please pay <span className="tnum font-bold">{bdt(order.total)}</span> to the delivery person.</span>
          )}
        </div>
        <p className="mt-5 text-[12.5px] text-ink-faint">Thank you for shopping with {page.name}. Invoice {order.orderId} · via Gomostha</p>
      </section>
    </div>
  );
}
