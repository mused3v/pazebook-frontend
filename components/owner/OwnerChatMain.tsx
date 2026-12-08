"use client";
import { useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import { fetchPages, ownerChat, patchPageConfig, type PPage, type PProduct } from "@/api-service/api-service";
import { ApiError, clearSession } from "@/api-service/interceptor";

/* The gomostha ai chat body (Phase 1, 2026-12-02; moved into the
   floating overlay 2026-12-03 at the owner's order — no separate Chat
   tab any more). The owner talks to their gomostha instead of hunting
   through tabs — "ajke koto sell holo?", "ki pending ache?" — adds
   products by photo (the chat ASKS first: product, or just a photo?),
   or pulls product drafts from the Page's own Facebook posts. Every
   answer is computed on the backend from real store data; this panel
   only renders what the backend says. Access is the owner's login —
   the API refuses anyone without the owner's token. */

type Msg = { from: "owner" | "agent"; text: string; photo?: string };

const CHIPS = [
  { label: "আজকের সেল", send: "ajke koto sell holo?" },
  { label: "Latest orders", send: "last order gulo dekhao" },
  { label: "কী pending আছে?", send: "ki pending ache?" },
  { label: "Best seller", send: "best selling product konta?" },
  { label: "Top customers", send: "top customers kara?" },
  { label: "Stock", send: "stock ki obostha?" },
  { label: "Import from Facebook", send: "import" },
];

const tk = (n: number) => `৳${Math.round(n).toLocaleString("en-IN")}`;

function greeting(page: PPage): Msg {
  return {
    from: "agent",
    text: `Hello! I am your gomostha for ${page.name}. Ask me about today's sales, your orders, what is pending, or your stock. Send a photo and I will ask before adding anything — or tap "Import from Facebook" and I will pull products from your Page posts.`,
  };
}

function compressImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, 1000 / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      const ctx = canvas.getContext("2d");
      if (!ctx) { URL.revokeObjectURL(url); reject(new Error("canvas")); return; }
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL("image/jpeg", 0.72));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("image")); };
    img.src = url;
  });
}

export default function OwnerChatBody() {
  const [pages, setPages] = useState<PPage[]>([]);
  const [page, setPage] = useState<PPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [drafts, setDrafts] = useState<PProduct[] | null>(null);
  const [checked, setChecked] = useState<Set<string>>(new Set());
  const [draftPrices, setDraftPrices] = useState<Record<string, string>>({});
  const [pendingPhoto, setPendingPhoto] = useState<string | null>(null);
  const [photoForm, setPhotoForm] = useState<{ dataUrl: string; name: string; price: string; stock: string } | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    (async () => {
      try {
        const list = await fetchPages();
        setPages(list);
        if (list.length) { setPage(list[0]); setMsgs([greeting(list[0])]); }
      } catch (err) {
        if (err instanceof ApiError && err.status === 401) {
          clearSession();
          window.location.href = "/owner/login?next=/owner";
          return;
        }
        toast.error("Could not load your pages. Please refresh.");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [msgs, drafts, photoForm, pendingPhoto, busy]);

  function switchPage(p: PPage) {
    setPage(p);
    setMsgs([greeting(p)]);
    setDrafts(null);
    setPhotoForm(null);
    setPendingPhoto(null);
  }

  async function send(text: string) {
    const clean = text.trim();
    if (!clean || !page || busy) return;
    setInput("");
    setMsgs((m) => [...m, { from: "owner", text: clean }]);
    setBusy(true);
    try {
      const r = await ownerChat(page.id, clean);
      setMsgs((m) => [...m, ...r.replies.map((x) => ({ from: "agent" as const, text: x.text }))]);
      if (r.drafts && r.drafts.length) {
        setDrafts(r.drafts);
        setChecked(new Set(r.drafts.map((d) => d.ID)));
        setDraftPrices(Object.fromEntries(r.drafts.map((d) => [d.ID, d.Price ? String(d.Price) : ""])));
      }
    } catch {
      setMsgs((m) => [...m, { from: "agent", text: "Sorry — I could not answer just now. Please try again in a moment." }]);
    } finally {
      setBusy(false);
    }
  }

  async function addSelectedDrafts() {
    if (!page || !drafts) return;
    const chosen = drafts
      .filter((d) => checked.has(d.ID))
      .map((d) => ({ ...d, Price: Math.max(0, Math.round(Number(draftPrices[d.ID]) || 0)) }));
    if (!chosen.length) { toast.error("Tick at least one product first."); return; }
    if (chosen.some((d) => d.Price <= 0)) { toast.error("Set a price for every ticked product — the shop cannot sell a ৳0 product."); return; }
    setBusy(true);
    try {
      const have = new Set(page.products.map((p) => p.ID));
      const merged = [...page.products, ...chosen.filter((d) => !have.has(d.ID))];
      const updated = await patchPageConfig(page.id, { products: merged });
      setPage(updated);
      setPages((ps) => ps.map((p) => (p.id === updated.id ? updated : p)));
      setMsgs((m) => [...m, { from: "agent", text: `Done — ${chosen.length} product${chosen.length > 1 ? "s" : ""} added to your shop: ${chosen.map((d) => d.Name).join(", ")}. Customers can order them now.` }]);
      setDrafts(null);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not save the products. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function savePhotoProduct() {
    if (!page || !photoForm) return;
    const name = photoForm.name.trim();
    const price = Math.round(Number(photoForm.price) || 0);
    if (!name) { toast.error("Give the product a name."); return; }
    if (price <= 0) { toast.error("Set the price — the shop cannot sell a ৳0 product."); return; }
    const product: PProduct = {
      ID: `p-chat-${Date.now().toString(36)}`,
      Name: name, Price: price, Size: "", Color: "",
      Stock: Math.max(0, Math.round(Number(photoForm.stock) || 0)),
      Photo: photoForm.dataUrl,
    };
    setBusy(true);
    try {
      const updated = await patchPageConfig(page.id, { products: [...page.products, product] });
      setPage(updated);
      setPages((ps) => ps.map((p) => (p.id === updated.id ? updated : p)));
      setMsgs((m) => [...m, { from: "agent", text: `Done — "${name}" is in your shop at ${tk(price)}${product.Stock ? ` with ${product.Stock} in stock` : ""}. Customers can order it now.` }]);
      setPhotoForm(null);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not save the product. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  /* A photo is NEVER blindly counted as a product (owner's rule,
     2026-12-03): the chat shows the photo, then ASKS — add it as a
     product, or is it just a photo the owner needs help with? */
  async function onPhotoPicked(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      const dataUrl = await compressImage(file);
      setMsgs((m) => [
        ...m,
        { from: "owner", text: "Photo:", photo: dataUrl },
        { from: "agent", text: "Got your photo. Is this a product you want to add to your shop — or just a photo you need help with?" },
      ]);
      setPendingPhoto(dataUrl);
      setPhotoForm(null);
    } catch {
      toast.error("That photo could not be read. Try another one.");
    }
  }

  function photoAsProduct() {
    if (!pendingPhoto) return;
    setPhotoForm({ dataUrl: pendingPhoto, name: "", price: "", stock: "" });
    setPendingPhoto(null);
  }

  function photoJustPhoto() {
    setPendingPhoto(null);
    setMsgs((m) => [...m, { from: "agent", text: "Okay — kept as just a photo, nothing was added to your shop. Tell me what you'd like to do with it — for example, use it in a post, or describe something else you need." }]);
  }

  if (loading) {
    return <p className="py-10 text-center text-[14px] text-ink-faint">Loading…</p>;
  }
  if (!page) {
    return <p className="py-10 text-center text-[14px] text-ink-faint">No Page yet — apply or add a Page first.</p>;
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      {pages.length > 1 && (
        <div className="no-scrollbar flex flex-none gap-1.5 overflow-x-auto border-b border-line px-3 py-2">
          {pages.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => switchPage(p)}
              className={`flex-none whitespace-nowrap rounded-full border px-3 py-1 text-[12.5px] font-semibold ${page?.id === p.id ? "border-accent bg-accent/10 text-navy-deep" : "border-line bg-panel text-ink-soft"}`}
            >
              {p.name}
            </button>
          ))}
        </div>
      )}

      {/* Messages */}
      <div ref={scrollRef} className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4">
        {msgs.map((m, i) => (
          <div key={i} className={`flex ${m.from === "owner" ? "justify-end" : "justify-start"}`}>
            <div className={`max-w-[85%] whitespace-pre-line rounded-2xl px-3.5 py-2.5 text-[14px] leading-relaxed ${m.from === "owner" ? "rounded-br-md bg-accent text-accent-ink" : "rounded-bl-md bg-mist text-ink"}`}>
              {m.photo && <img src={m.photo} alt="Shared in chat" className="mb-2 max-h-44 rounded-lg object-cover" />}
              {m.text}
            </div>
          </div>
        ))}
        {busy && (
          <div className="flex justify-start">
            <div className="rounded-2xl rounded-bl-md bg-mist px-3.5 py-2.5 text-[14px] text-ink-faint">Thinking…</div>
          </div>
        )}

        {/* Photo intent ask — product, or just a photo? */}
        {pendingPhoto && (
          <div className="rounded-xl border border-line bg-panel p-3.5">
            <div className="text-[13px] font-bold text-navy-deep">What should I do with this photo?</div>
            <div className="mt-2.5 flex flex-wrap gap-2">
              <button type="button" onClick={photoAsProduct} className="rounded-lg bg-accent px-4 py-2 text-[13.5px] font-bold text-accent-ink">Add as a product</button>
              <button type="button" onClick={photoJustPhoto} className="rounded-lg border border-line px-4 py-2 text-[13.5px] font-semibold text-ink-soft">Just a photo — help me with it</button>
            </div>
          </div>
        )}

        {/* Photo product form */}
        {photoForm && (
          <div className="rounded-xl border border-line bg-panel p-3.5">
            <div className="text-[13px] font-bold text-navy-deep">Add this product</div>
            <div className="mt-2.5 grid gap-2">
              <input value={photoForm.name} onChange={(e) => setPhotoForm({ ...photoForm, name: e.target.value })} placeholder="Product name" className="rounded-lg border border-line bg-background px-3 py-2 text-[16px] text-ink outline-none focus:border-accent sm:text-[14px]" />
              <div className="grid grid-cols-2 gap-2">
                <input value={photoForm.price} onChange={(e) => setPhotoForm({ ...photoForm, price: e.target.value })} placeholder="Price (৳)" inputMode="numeric" className="rounded-lg border border-line bg-background px-3 py-2 text-[16px] text-ink outline-none focus:border-accent sm:text-[14px]" />
                <input value={photoForm.stock} onChange={(e) => setPhotoForm({ ...photoForm, stock: e.target.value })} placeholder="Stock (optional)" inputMode="numeric" className="rounded-lg border border-line bg-background px-3 py-2 text-[16px] text-ink outline-none focus:border-accent sm:text-[14px]" />
              </div>
            </div>
            <div className="mt-3 flex gap-2">
              <button type="button" disabled={busy} onClick={savePhotoProduct} className="rounded-lg bg-accent px-4 py-2 text-[13.5px] font-bold text-accent-ink disabled:opacity-50">Add to shop</button>
              <button type="button" onClick={() => setPhotoForm(null)} className="rounded-lg border border-line px-4 py-2 text-[13.5px] font-semibold text-ink-soft">Cancel</button>
            </div>
          </div>
        )}

        {/* Import drafts */}
        {drafts && (
          <div className="rounded-xl border border-line bg-panel p-3.5">
            <div className="flex items-baseline justify-between gap-3">
              <div className="text-[13px] font-bold text-navy-deep">Products found in your Page posts</div>
              <button type="button" onClick={() => setDrafts(null)} className="text-[12.5px] font-semibold text-ink-faint">Dismiss</button>
            </div>
            <div className="mt-2.5 divide-y divide-line">
              {drafts.map((d) => (
                <label key={d.ID} className="flex cursor-pointer items-center gap-3 py-2.5">
                  <input
                    type="checkbox"
                    checked={checked.has(d.ID)}
                    onChange={(e) => setChecked((s) => { const n = new Set(s); if (e.target.checked) n.add(d.ID); else n.delete(d.ID); return n; })}
                    className="h-4 w-4 flex-none accent-[#16703c]"
                  />
                  {d.Photo && <img src={d.Photo} alt="" className="h-11 w-11 flex-none rounded-lg object-cover" />}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13.5px] font-semibold text-ink">{d.Name}</span>
                    <span className="block text-[12px] text-ink-faint">{d.Size || d.Color ? [d.Size, d.Color].filter(Boolean).join(" · ") : "From your Page post"}</span>
                  </span>
                  <span className="flex flex-none items-center gap-1 text-[13px] text-ink-soft">
                    ৳
                    <input
                      value={draftPrices[d.ID] ?? ""}
                      onChange={(e) => setDraftPrices((p) => ({ ...p, [d.ID]: e.target.value }))}
                      placeholder="Price"
                      inputMode="numeric"
                      className="w-20 rounded-md border border-line bg-background px-2 py-1 text-[16px] text-ink outline-none focus:border-accent sm:text-[13px]"
                    />
                  </span>
                </label>
              ))}
            </div>
            <button type="button" disabled={busy} onClick={addSelectedDrafts} className="mt-3 rounded-lg bg-accent px-4 py-2 text-[13.5px] font-bold text-accent-ink disabled:opacity-50">
              Add selected to shop
            </button>
          </div>
        )}
      </div>

      {/* Suggestion chips — the AI offers the next question so the
          owner often needs only one tap, not typing. */}
      <div className="no-scrollbar flex flex-none gap-1.5 overflow-x-auto border-t border-line px-3 py-2.5">
        {CHIPS.map((c) => (
          <button key={c.label} type="button" disabled={busy} onClick={() => send(c.send)} className="flex-none whitespace-nowrap rounded-full border border-line bg-background px-3 py-1.5 text-[12.5px] font-semibold text-ink-soft transition-colors hover:text-ink disabled:opacity-50">
            {c.label}
          </button>
        ))}
      </div>

      {/* Input */}
      <div className="flex flex-none items-center gap-2 border-t border-line p-3">
        <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={onPhotoPicked} />
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          aria-label="Send a photo"
          title="Send a photo"
          className="flex h-10 w-10 flex-none items-center justify-center rounded-full border border-line text-ink-soft transition-colors hover:text-ink"
        >
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="5" width="18" height="15" rx="2" /><circle cx="9" cy="10" r="1.6" /><path d="m4.5 18 5-5 3.5 3.5L16 13l3.5 3.5" /></svg>
        </button>
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") send(input); }}
          placeholder="Ask your gomostha…"
          className="min-w-0 flex-1 rounded-full border border-line bg-background px-4 py-2.5 text-[16px] text-ink outline-none focus:border-accent sm:text-[14px]"
        />
        <button type="button" disabled={busy || !input.trim()} onClick={() => send(input)} className="flex-none rounded-full bg-accent px-5 py-2.5 text-[14px] font-bold text-accent-ink disabled:opacity-50">
          Send
        </button>
      </div>
    </div>
  );
}
