"use client";
import { useEffect, useRef, useState } from "react";

/* The landing demonstration: a clearly-labelled SAMPLE shop running a
   scripted version of the real tap-first order flow. No backend, no
   invented business data — sample products, sample prices, and the same
   steps a customer takes with a live agent (product → option → quantity
   → summary → confirmed COD order). */

type Product = {
  id: string;
  name: string;
  price: number;
  oldPrice?: number;
  stock: number;
  optionLabel: string;
  options: string[];
};

const PRODUCTS: Product[] = [
  { id: "p1", name: "Jamdani Saree", price: 4850, oldPrice: 5600, stock: 4, optionLabel: "Choose a colour", options: ["Maroon", "Teal", "Black"] },
  { id: "p2", name: "Cotton Panjabi", price: 1450, oldPrice: 1800, stock: 12, optionLabel: "Choose a size", options: ["M", "L", "XL"] },
  { id: "p3", name: "Handloom Tote Bag", price: 650, stock: 25, optionLabel: "Choose a colour", options: ["Natural", "Indigo"] },
];
const DELIVERY = 60;

type Msg = { from: "agent" | "customer"; text: string; product?: Product; summary?: { p: Product; opt: string; qty: number } };
type Stage = "products" | "option" | "qty" | "confirm" | "done";

const bdt = (n: number) => `BDT ${n.toLocaleString("en-IN")}`;

export default function DemoChat() {
  const [msgs, setMsgs] = useState<Msg[]>([
    { from: "agent", text: "Assalamu Alaikum! Welcome to Sari House. Tap a product to see it — or ask me anything about the shop." },
  ]);
  const [stage, setStage] = useState<Stage>("products");
  const [current, setCurrent] = useState<Product | null>(null);
  const [option, setOption] = useState("");
  const [qty, setQty] = useState(1);
  const [typed, setTyped] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [msgs]);

  const say = (m: Msg) => setMsgs((v) => [...v, m]);

  function pickProduct(p: Product) {
    setCurrent(p);
    say({ from: "customer", text: p.name });
    say({ from: "agent", text: `${p.name} — ${bdt(p.price)}${p.stock <= 5 ? `. Only ${p.stock} left in stock` : ""}. ${p.optionLabel}:`, product: p });
    setStage("option");
  }

  function pickOption(o: string) {
    if (!current) return;
    setOption(o);
    say({ from: "customer", text: o });
    say({ from: "agent", text: `Good choice. How many would you like?` });
    setStage("qty");
  }

  function pickQty(q: number) {
    if (!current) return;
    setQty(q);
    say({ from: "customer", text: String(q) });
    say({
      from: "agent",
      text: "Here is your order. Please check it, then confirm — you pay cash when it arrives.",
      summary: { p: current, opt: option, qty: q },
    });
    setStage("confirm");
  }

  function confirm() {
    say({ from: "customer", text: "Confirm order" });
    say({
      from: "agent",
      text: "Order confirmed — thank you! In the live agent, your name, phone and address are collected here, the order lands in the owner's dashboard instantly, and the courier booking is prepared for approval.",
    });
    setStage("done");
  }

  function reset() {
    setMsgs([{ from: "agent", text: "Assalamu Alaikum! Welcome to Sari House. Tap a product to see it — or ask me anything about the shop." }]);
    setStage("products");
    setCurrent(null);
    setOption("");
    setQty(1);
  }

  function sendTyped(e: React.FormEvent) {
    e.preventDefault();
    const t = typed.trim();
    if (!t) return;
    setTyped("");
    say({ from: "customer", text: t });
    say({
      from: "agent",
      text: "In this demonstration the ordering works by taps. A live Gomostha agent also answers typed questions — but only from its owner's own catalogue, prices and rules, never invented ones.",
    });
  }

  const chips: { label: string; onClick: () => void }[] =
    stage === "products"
      ? PRODUCTS.map((p) => ({ label: `${p.name} · ${bdt(p.price)}`, onClick: () => pickProduct(p) }))
      : stage === "option" && current
        ? current.options.map((o) => ({ label: o, onClick: () => pickOption(o) }))
        : stage === "qty"
          ? [1, 2, 3].map((q) => ({ label: `${q}`, onClick: () => pickQty(q) }))
          : stage === "confirm"
            ? [
                { label: "Confirm COD order", onClick: confirm },
                { label: "Start over", onClick: reset },
              ]
            : [{ label: "Try the flow again", onClick: reset }];

  return (
    <div className="flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-panel">
      {/* Chat header */}
      <div className="flex items-center gap-3 border-b border-line px-5 py-3.5">
        <span className="flex h-9 w-9 flex-none items-center justify-center rounded-full bg-mist text-[14px] font-extrabold text-navy-deep">S</span>
        <div className="min-w-0">
          <div className="truncate text-[14.5px] font-bold text-ink">Sari House</div>
          <div className="text-[12px] text-ink-faint">Sample shop · demonstration</div>
        </div>
        <span className="ml-auto flex flex-none items-center gap-1.5 text-[12px] font-semibold text-good">
          <span className="h-2 w-2 rounded-full bg-good" aria-hidden /> Agent on
        </span>
      </div>

      {/* Messages */}
      <div ref={scrollRef} className="h-[340px] flex-1 space-y-3 overflow-y-auto px-4 py-4 sm:h-[380px]">
        {msgs.map((m, i) => (
          <div key={i} className={`flex ${m.from === "customer" ? "justify-end" : "justify-start"}`}>
            <div
              className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-[13.5px] leading-relaxed ${
                m.from === "customer" ? "rounded-br-md bg-accent text-accent-ink" : "rounded-bl-md bg-mist text-ink"
              }`}
            >
              <p>{m.text}</p>
              {m.product && (
                <div className="mt-2.5 flex items-center gap-3 rounded-[10px] bg-panel px-3 py-2.5">
                  <span className="flex h-10 w-10 flex-none items-center justify-center rounded-[8px] bg-mist text-[15px] font-extrabold text-navy-deep">
                    {m.product.name.charAt(0)}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-[13.5px] font-bold text-ink">{m.product.name}</span>
                    <span className="tnum block text-[12.5px] text-ink-soft">
                      {bdt(m.product.price)}
                      {m.product.oldPrice && <span className="ml-1.5 line-through opacity-70">{bdt(m.product.oldPrice)}</span>}
                    </span>
                  </span>
                </div>
              )}
              {m.summary && (
                <div className="mt-2.5 rounded-[10px] bg-panel px-3 py-2.5 text-ink">
                  <div className="flex justify-between gap-3"><span>{m.summary.p.name} ({m.summary.opt}) × {m.summary.qty}</span><span className="tnum font-semibold">{bdt(m.summary.p.price * m.summary.qty)}</span></div>
                  <div className="mt-1 flex justify-between gap-3 text-ink-soft"><span>Delivery (inside Dhaka)</span><span className="tnum">{bdt(DELIVERY)}</span></div>
                  <div className="mt-1.5 flex justify-between gap-3 border-t border-line pt-1.5 font-bold"><span>Total — pay on delivery</span><span className="tnum">{bdt(m.summary.p.price * m.summary.qty + DELIVERY)}</span></div>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Quick replies + input */}
      <div className="border-t border-line px-4 pb-4 pt-3">
        <div className="flex flex-wrap gap-2">
          {chips.map((c) => (
            <button
              key={c.label}
              type="button"
              onClick={c.onClick}
              className="rounded-full border border-line bg-panel px-3.5 py-2 text-[13px] font-semibold text-ink transition-colors hover:border-accent hover:text-accent"
            >
              {c.label}
            </button>
          ))}
        </div>
        <form onSubmit={sendTyped} className="mt-3 flex gap-2">
          <input
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            placeholder="Type a message…"
            aria-label="Type a message"
            className="min-w-0 flex-1 rounded-[10px] border border-line bg-panel px-3.5 py-2.5 text-[16px] text-ink outline-none placeholder:text-ink-faint focus:border-accent sm:text-[14px]"
          />
          <button type="submit" className="flex-none rounded-[10px] bg-accent px-4 py-2.5 text-[14px] font-bold text-accent-ink transition-opacity hover:opacity-90">
            Send
          </button>
        </form>
      </div>
    </div>
  );
}
