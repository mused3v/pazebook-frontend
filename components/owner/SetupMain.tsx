"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import { useSearchParams } from "next/navigation";
import {
  connectPage,
  disconnectCourier,
  fetchFacebookConnectUrl,
  fetchPages,
  patchPageConfig,
  parseProductsText,
  saveCourier,
  setWholesaleCode,
  type PExample,
  type PPage,
  type PPageConfig,
  type PProduct,
} from "@/api-service/api-service";
import { ApiError, clearSession } from "@/api-service/interceptor";
import OwnerNav from "./OwnerNav";
import SandboxChat from "./SandboxChat";

const STEPS = [
  { id: "connect", label: "Connect" },
  { id: "teach", label: "Teach" },
  { id: "website", label: "Website" },
  { id: "choose", label: "Choose jobs" },
  { id: "test", label: "Test" },
  { id: "live", label: "Go live" },
] as const;
type StepId = (typeof STEPS)[number]["id"];

const CAPABILITIES: { key: string; name: string; blurb: string }[] = [
  { key: "answer", name: "Answer questions", blurb: "Replies to customer questions from what you taught it — never from outside your shop." },
  { key: "orders", name: "Take orders", blurb: "Guides the customer through product, size, quantity and address, then writes the order." },
  { key: "cod", name: "Confirm COD orders", blurb: "Confirms cash-on-delivery orders and the delivery charge with the customer." },
  { key: "delivery", name: "Delivery updates", blurb: "Tells customers the charge and delivery time for inside and outside the city." },
  { key: "posts", name: "Draft posts", blurb: "Prepares post ideas and captions for you. Drafts only — you approve before anything publishes." },
  { key: "report", name: "Daily report", blurb: "Sends you a plain summary of orders, questions and what needs you." },
];

const SHOP_TYPES: { id: string; name: string; blurb: string }[] = [
  { id: "general", name: "General", blurb: "The all-purpose shop — suits anything you sell." },
  { id: "fashion", name: "Clothes & fashion", blurb: "Tall photos, clean centred cards — made for wearables." },
  { id: "grocery", name: "Grocery & food", blurb: "List cards, discount badges and search — like a modern bazaar." },
  { id: "beauty", name: "Cosmetics & beauty", blurb: "Soft, airy, centred cards with extra-round photos." },
  { id: "plants", name: "Plants & trees", blurb: "Calm and roomy, square photos, gentle spacing." },
  { id: "craft", name: "Handmade & craft", blurb: "Editorial bordered cards — a maker's catalogue feel." },
];

const PREVIEW_ACCENTS: Record<string, { base: string; deep: string }> = {
  navy: { base: "#0b5cad", deep: "#16305e" },
  emerald: { base: "#0e7a4f", deep: "#093f29" },
  rose: { base: "#be3455", deep: "#6d1a30" },
  amber: { base: "#b45309", deep: "#6e3203" },
  violet: { base: "#6d4fc2", deep: "#3a2769" },
};

/* A living miniature of the public shop, drawn from the settings as
   the owner changes them — the modern-website-builder feel. */
function ShopPreview({ name, tagline, accent, heroStyle, cardStyle, photoShape, type, products }: {
  name: string; tagline: string; accent: string; heroStyle: string; cardStyle: string; photoShape: string; type: string;
  products: PProduct[];
}) {
  const acc = PREVIEW_ACCENTS[accent] || PREVIEW_ACCENTS.navy;
  const items: PProduct[] = products.length >= 2 ? products.slice(0, 2) : [
    { ID: "demo1", Name: "Your product", Price: 1200, Size: "", Color: "", Stock: 5 },
    { ID: "demo2", Name: "Second product", Price: 850, OldPrice: 1000, Size: "", Color: "", Stock: 3 },
  ];
  const shape = type === "fashion" || type === "beauty" ? "portrait" : type === "craft" || type === "plants" ? "square" : photoShape;
  const shell = cardStyle === "sharp" || type === "craft"
    ? "overflow-hidden rounded-[6px] border border-line bg-panel"
    : cardStyle === "minimal"
      ? ""
      : `overflow-hidden bg-panel ring-1 ring-line ${type === "beauty" ? "rounded-[20px]" : "rounded-[16px]"}`;
  const bdt = (n: number) => `৳${Math.round(n).toLocaleString("en-IN")}`;
  return (
    <div className="overflow-hidden rounded-[18px] border border-line bg-background">
      {heroStyle === "clean" ? (
        <div className="px-4 py-4" style={{ background: `color-mix(in srgb, ${acc.base} 9%, transparent)` }}>
          <p className="text-[8.5px] font-semibold uppercase tracking-[0.14em]" style={{ color: acc.base }}>Shop</p>
          <p className="mt-0.5 truncate text-[17px] font-black tracking-[-0.02em] text-navy-deep">{name}</p>
          {tagline && <p className="truncate text-[11px] text-ink-soft">{tagline}</p>}
        </div>
      ) : (
        <div className="px-4 pb-4 pt-8" style={{ background: `linear-gradient(125deg, ${acc.deep} 0%, ${acc.base} 92%)` }}>
          <p className="text-[8.5px] font-semibold uppercase tracking-[0.14em] text-white/70">Shop</p>
          <p className="mt-0.5 truncate text-[17px] font-black tracking-[-0.02em] text-white">{name}</p>
          {tagline && <p className="truncate text-[11px] text-white/85">{tagline}</p>}
        </div>
      )}
      <div className="flex gap-1.5 px-3 pt-3">
        <span className="rounded-full bg-mist px-2 py-1 text-[9px] font-semibold text-ink-soft">Inside Dhaka ৳60</span>
        <span className="rounded-full bg-mist px-2 py-1 text-[9px] font-semibold text-ink-soft">Cash on delivery</span>
      </div>
      {type === "grocery" || cardStyle === "bazaar" ? (
        <div className="space-y-2.5 px-3 py-3">
          {items.map((p) => (
            <div key={p.ID} className="relative flex gap-2.5 rounded-[12px] bg-panel p-2.5 ring-1 ring-line">
              {p.OldPrice && p.OldPrice > p.Price && (
                <span className="absolute -right-1.5 -top-1.5 flex h-8 w-8 rotate-[8deg] items-center justify-center rounded-full bg-[#d92b2b] text-center text-[6.5px] font-black leading-[1.05] text-white">Save<br />{bdt(p.OldPrice - p.Price)}</span>
              )}
              <div className="flex h-[52px] w-[52px] shrink-0 items-center justify-center overflow-hidden rounded-[8px] bg-mist">
                {p.Photo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={p.Photo} alt="" className="h-full w-full object-cover" />
                ) : (
                  <span className="text-[18px] font-black text-line">{p.Name.charAt(0).toUpperCase()}</span>
                )}
              </div>
              <div className="min-w-0">
                <p className="truncate text-[11.5px] font-bold text-ink">{p.Name}</p>
                <p className="tnum text-[12.5px] font-black" style={{ color: acc.base }}>{bdt(p.Price)}</p>
                <span className="mt-1 inline-block rounded-full px-2.5 py-0.5 text-[9px] font-bold text-white" style={{ background: acc.base }}>Order now</span>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-2.5 px-3 py-3">
          {items.map((p) => (
            <div key={p.ID} className={shell}>
              <div className={`${shape === "square" ? "aspect-square" : "aspect-[4/5]"} flex w-full items-center justify-center overflow-hidden bg-mist ${cardStyle === "minimal" ? "rounded-[12px]" : ""}`}>
                {p.Photo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={p.Photo} alt="" className="h-full w-full object-cover" />
                ) : (
                  <span className="text-[22px] font-black text-line">{p.Name.charAt(0).toUpperCase()}</span>
                )}
              </div>
              <div className={`px-2.5 py-2.5 ${type === "fashion" || type === "beauty" ? "text-center" : ""}`}>
                <p className="truncate text-[11.5px] font-bold text-ink">{p.Name}</p>
                <p className="tnum mt-0.5 text-[13px] font-black text-ink">{bdt(p.Price)}</p>
                <span className="mt-1.5 block rounded-full py-1 text-center text-[9px] font-bold text-white" style={{ background: acc.base }}>Order now</span>
              </div>
            </div>
          ))}
        </div>
      )}
      <p className="border-t border-line px-3 py-2 text-center text-[9px] text-ink-faint">Live preview — your real shop updates on save</p>
    </div>
  );
}

const TOPICS = ["General", "Greetings", "Products", "Delivery", "Offers", "Tricky customers", "Voice"];

const TRICK_TEMPLATES: PExample[] = [
  { Question: "Customer says: bKash korechi, screenshot pathiyechi (but no real payment)", Answer: "Order confirm korar age amra payment ta check kore nebo. Apnar bKash number er last 4 digit bolun, amra mileye janacchi.", Topic: "Tricky customers" },
  { Question: "Customer pressures: delivery charge free na dile order korbo na", Answer: "Dukkhito, delivery charge free deya jay na. Tobe [amount] takar upore order korle delivery free paben.", Topic: "Tricky customers" },
  { Question: "Customer says: product pathiye din, taka pore dibo", Answer: "Amra cash on delivery te product pathai — product hate peye check kore taka diben. Age taka deyar dorkar nai, pore deyar o option nai.", Topic: "Tricky customers" },
  { Question: "Customer claims a much lower price from another page", Answer: "Onno page er price niye amra bolte parbo na. Amader price quality onujayi thik kora. Apni product hate peye check kore kinben — risk nai.", Topic: "Tricky customers" },
  { Question: "Customer asks for a huge discount, far beyond the limit", Answer: "Eto discount deya possible na. Sorbochcho [maxDiscount]% porjonto ami chhar dite pari — ete apnar total hobe [total].", Topic: "Tricky customers" },
];

const inputCls = "w-full rounded-[10px] border border-line bg-panel px-3.5 py-2.5 text-[16px] text-ink sm:text-[14.5px] outline-none placeholder:text-ink-faint focus:border-accent";
const labelCls = "mb-1.5 block text-[12.5px] font-semibold text-ink-soft";

function Seg<T extends string>({ value, options, onChange }: { value: T; options: { v: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <div className="no-scrollbar flex max-w-full gap-1 overflow-x-auto rounded-full bg-mist p-1">
      {options.map((o) => (
        <button key={o.v} type="button" onClick={() => onChange(o.v)} className={`flex-none whitespace-nowrap rounded-full px-3 py-1.5 text-[13px] font-semibold transition-colors ${value === o.v ? "bg-panel text-ink" : "text-ink-soft hover:text-ink"}`}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

function Toggle({ on, onClick, label, busy }: { on: boolean; onClick: () => void; label: string; busy?: boolean }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} disabled={busy} onClick={onClick} className={`relative h-6 w-11 shrink-0 rounded-full transition-colors disabled:opacity-50 ${on ? "bg-accent" : "bg-line"}`}>
      <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-all ${on ? "left-[22px]" : "left-0.5"}`} />
    </button>
  );
}

export default function SetupMain() {
  const [pages, setPages] = useState<PPage[]>([]);
  const [page, setPage] = useState<PPage | null>(null);
  const [step, setStep] = useState<StepId>("teach");
  const [loading, setLoading] = useState(true);

  const [cfg, setCfg] = useState<PPageConfig | null>(null);
  const [products, setProducts] = useState<PProduct[]>([]);
  const [examples, setExamples] = useState<PExample[]>([]);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [connectBusy, setConnectBusy] = useState(false);
  const [fbBusy, setFbBusy] = useState(false);
  const [courierKeys, setCourierKeys] = useState({ apiKey: "", secretKey: "" });
  const [courierBusy, setCourierBusy] = useState(false);
  const [wsCode, setWsCode] = useState("");
  const [wsCodeBusy, setWsCodeBusy] = useState(false);
  const searchParams = useSearchParams();
  const [capBusy, setCapBusy] = useState("");

  const [np, setNp] = useState({ Name: "", Price: "", OldPrice: "", Size: "", Color: "", Stock: "" });
  const [pasteText, setPasteText] = useState("");
  const [pasteBusy, setPasteBusy] = useState(false);

  async function onParsePaste() {
    if (!page || !pasteText.trim()) return;
    setPasteBusy(true);
    try {
      const { drafts, skipped } = await parseProductsText(page.id, pasteText);
      if (drafts.length) {
        setProducts((ps) => [...ps, ...drafts]);
        touch();
        toast.success(`${drafts.length} product${drafts.length > 1 ? "s" : ""} read — check them below, then Save teaching`);
      }
      if (skipped.length) toast(`Could not read ${skipped.length} line${skipped.length > 1 ? "s" : ""} — add those by hand below`, { icon: "✎" });
      if (!drafts.length && !skipped.length) toast.error("Nothing to read — one product per line, with its price.");
      if (drafts.length) setPasteText("");
    } catch {
      toast.error("Could not read that. Please try again.");
    } finally {
      setPasteBusy(false);
    }
  }
  const [ne, setNe] = useState<PExample>({ Question: "", Answer: "", Topic: "General" });

  useEffect(() => {
    (async () => {
      try {
        const list = await fetchPages();
        setPages(list);
        if (list.length) selectPage(list[0], true);
      } catch (err) {
        if (err instanceof ApiError && err.status === 401) {
          clearSession();
          window.location.href = "/owner/login?next=/owner/setup";
          return;
        }
        toast.error("Could not load your pages. Please refresh.");
      } finally {
        setLoading(false);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* Returning from Facebook's own connect page. */
  useEffect(() => {
    const fb = searchParams.get("fb");
    if (!fb) return;
    if (fb === "connected") {
      toast.success("Your Page is connected through Facebook");
      setStep("connect");
      void (async () => {
        const list = await fetchPages().catch(() => []);
        if (list.length) {
          setPages(list);
          const current = list.find((p) => p.id === page?.id) || list[0];
          selectPage(current, true);
        }
      })();
    } else if (fb === "nomatch") {
      const n = searchParams.get("pages");
      toast.error(`That Facebook account manages ${n && n !== "0" ? `${n} Page(s)` : "no Pages"} — but not this one. Log into Facebook as an admin of this Page and try again.`, { duration: 8000 });
      setStep("connect");
    } else if (fb === "off") {
      toast.error("Facebook connect is not switched on yet.");
      setStep("connect");
    } else if (fb === "dialog") {
      toast.error(`Facebook refused the sign-in (code ${searchParams.get("code") || "?"}). Tell Muse this code and he will fix it.`, { duration: 10000 });
      setStep("connect");
    } else if (fb === "error") {
      const why = searchParams.get("why");
      toast.error(`The connect broke at the "${searchParams.get("step") || "?"}" step${why ? `: ${why}` : ""}. Tell Muse exactly this and he will fix it.`, { duration: 12000 });
      setStep("connect");
    } else {
      toast.error("The Facebook connect did not finish. Please try again.");
      setStep("connect");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function onFacebook() {
    if (!page) return;
    setFbBusy(true);
    try {
      const url = await fetchFacebookConnectUrl(page.id);
      window.location.href = url;
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not start the Facebook connect.");
      setFbBusy(false);
    }
  }

  function selectPage(p: PPage, force = false) {
    if (!force && dirty && page && p.id !== page.id) {
      if (!window.confirm("You have unsaved changes for this Page. Switch Page and lose them?")) return;
    }
    setPage(p);
    setCfg({ ...p.config });
    setProducts(p.products.map((x) => ({ ...x })));
    setExamples(p.examples.map((x) => ({ ...x })));
    setDirty(false);
  }

  const touch = () => setDirty(true);
  const setC = <K extends keyof PPageConfig>(k: K, v: PPageConfig[K]) => {
    setCfg((c) => (c ? { ...c, [k]: v } : c));
    touch();
  };

  async function saveTeach() {
    if (!page || !cfg) return;
    setSaving(true);
    try {
      const updated = await patchPageConfig(page.id, { ...cfg, products, examples });
      setPage(updated);
      setPages((ps) => ps.map((p) => (p.id === updated.id ? updated : p)));
      setCfg({ ...updated.config });
      setProducts(updated.products.map((x) => ({ ...x })));
      setExamples(updated.examples.map((x) => ({ ...x })));
      setDirty(false);
      toast.success("Saved — your agent now knows this");
    } catch {
      toast.error("Could not save. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  async function onSaveCourier() {
    if (!page) return;
    setCourierBusy(true);
    try {
      await saveCourier(page.id, courierKeys.apiKey.trim(), courierKeys.secretKey.trim());
      const updated = { ...page, courierConnected: true };
      setPage(updated);
      setPages((ps) => ps.map((p) => (p.id === updated.id ? updated : p)));
      setCourierKeys({ apiKey: "", secretKey: "" });
      toast.success("Steadfast connected — you can book parcels from Orders");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not connect the courier.");
    } finally {
      setCourierBusy(false);
    }
  }

  async function onDisconnectCourier() {
    if (!page) return;
    setCourierBusy(true);
    try {
      await disconnectCourier(page.id);
      const updated = { ...page, courierConnected: false };
      setPage(updated);
      setPages((ps) => ps.map((p) => (p.id === updated.id ? updated : p)));
      toast.success("Courier disconnected");
    } catch {
      toast.error("Could not disconnect. Please try again.");
    } finally {
      setCourierBusy(false);
    }
  }

  async function onSetWsCode() {
    if (!page) return;
    setWsCodeBusy(true);
    try {
      await setWholesaleCode(page.id, wsCode.trim());
      setC("wholesaleEnabled", true);
      setWsCode("");
      toast.success("Wholesale code saved — the wholesale view is on");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not save the code.");
    } finally {
      setWsCodeBusy(false);
    }
  }

  async function onConnect() {
    if (!page) return;
    setConnectBusy(true);
    try {
      await connectPage(page.id);
      const updated = { ...page, connectState: "connected" };
      setPage(updated);
      setPages((ps) => ps.map((p) => (p.id === updated.id ? updated : p)));
      toast.success("Page marked as connected");
    } catch {
      toast.error("Could not connect. Please try again.");
    } finally {
      setConnectBusy(false);
    }
  }

  async function onCapability(key: string) {
    if (!page || !cfg) return;
    const next = !(cfg.agentCapabilities?.[key] ?? false);
    setCapBusy(key);
    try {
      const updated = await patchPageConfig(page.id, { agentCapabilities: { [key]: next } });
      setPage(updated);
      setPages((ps) => ps.map((p) => (p.id === updated.id ? updated : p)));
      setCfg({ ...updated.config });
    } catch {
      toast.error("Could not change that job. Please try again.");
    } finally {
      setCapBusy("");
    }
  }

  async function setStatus(next: "active" | "paused") {
    if (!page) return;
    try {
      const updated = await patchPageConfig(page.id, { agentStatus: next });
      setPage(updated);
      setPages((ps) => ps.map((p) => (p.id === updated.id ? updated : p)));
      setCfg({ ...updated.config });
      toast.success(next === "active" ? "Your agent is live" : "Agent paused");
    } catch {
      toast.error("Could not change the agent. Please try again.");
    }
  }

  const caps = cfg?.agentCapabilities || {};
  const stepDone: Record<StepId, boolean> = {
    connect: Boolean(page?.fbConnected),
    teach: (page?.products.length ?? 0) > 0,
    website: Boolean(cfg?.shopType || cfg?.shopTagline || cfg?.shopCover),
    choose: Boolean(caps.orders || caps.cod || caps.delivery || caps.posts || caps.report),
    test: false,
    live: cfg?.agentStatus === "active",
  };
  const readiness = useMemo(() => {
    const items = [
      { label: "Page connected through Facebook", done: Boolean(page?.fbConnected) },
      { label: "At least one product taught", done: (page?.products.length ?? 0) > 0 },
      { label: "Verified through Facebook", done: Boolean(page?.fbConnected) },
      { label: "Page approved", done: page?.status === "active" },
      { label: "Agent turned on", done: cfg?.agentStatus === "active" },
    ];
    return { items, pct: Math.round((items.filter((i) => i.done).length / items.length) * 100) };
  }, [page, cfg]);

  const newProductReady = np.Name.trim() !== "" && Number(np.Price) > 0;

  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 pb-28 sm:pb-16">
      <div className="pt-7">
        <h1 className="text-[22px] font-extrabold tracking-tight text-navy-deep sm:text-[26px]">Page setup</h1>
        <p className="mt-0.5 text-[14px] text-ink-soft">Connect your Page, teach the agent your shop, choose its jobs, test it, then go live.</p>
      </div>
      <OwnerNav />

      {loading ? (
        <p className="mt-10 text-[14px] text-ink-soft">Loading your pages…</p>
      ) : !page || !cfg ? (
        <section className="mt-6 rounded-2xl border border-line bg-panel px-4 py-6 sm:px-6 sm:py-8">
          <h2 className="text-[18px] font-extrabold text-navy-deep">No Page yet</h2>
          <p className="mt-1.5 text-[14px] text-ink-soft">Apply for a Page Agent first — setup opens once your Page exists.</p>
          <Link href="/apply" className="mt-4 inline-block rounded-[10px] bg-accent px-5 py-2.5 text-[14.5px] font-bold text-accent-ink hover:opacity-90">Start your Page Agent</Link>
        </section>
      ) : (
        <>
          {pages.length > 1 && (
            <div className="no-scrollbar mt-5 flex max-w-full gap-1 overflow-x-auto rounded-full bg-mist p-1" role="tablist" aria-label="Your pages">
              {pages.map((p) => (
                <button key={p.id} role="tab" aria-selected={p.id === page.id} onClick={() => selectPage(p)} className={`flex-none whitespace-nowrap rounded-full px-3.5 py-1.5 text-[13px] font-semibold transition-colors ${p.id === page.id ? "bg-panel text-ink" : "text-ink-soft hover:text-ink"}`}>
                  {p.name}
                </button>
              ))}
            </div>
          )}

          <div className="mt-5 grid gap-5 lg:grid-cols-[220px_1fr]">
            {/* Step rail */}
            <nav className="no-scrollbar -mx-4 flex gap-1 overflow-x-auto px-4 lg:mx-0 lg:flex-col lg:overflow-visible lg:px-0" aria-label="Setup steps">
              {STEPS.map((s, i) => (
                <button
                  key={s.id}
                  onClick={() => setStep(s.id)}
                  className={`flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full px-3 py-1.5 text-left text-[13.5px] font-semibold transition-colors lg:rounded-[10px] lg:px-3.5 lg:py-2 lg:text-[14px] ${step === s.id ? "bg-mist text-ink" : "text-ink-soft hover:text-ink"}`}
                >
                  <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${stepDone[s.id] ? "bg-accent text-accent-ink" : "border border-line text-ink-faint"}`}>
                    {stepDone[s.id] ? "✓" : i + 1}
                  </span>
                  {s.label}
                </button>
              ))}
            </nav>

            <div className="min-w-0">
              {step === "connect" && (
                <section className="rounded-2xl border border-line bg-panel px-4 py-4 sm:px-6 sm:py-5">
                  <h2 className="text-[16px] font-extrabold text-navy-deep">Connect {page.name}</h2>
                  <dl className="mt-2 divide-y divide-line text-[14px]">
                    <div className="flex items-baseline justify-between gap-4 py-3"><dt className="text-ink-soft">Facebook Page</dt><dd className="font-semibold text-ink">{page.pageUrl || page.name}</dd></div>
                    <div className="flex items-baseline justify-between gap-4 py-3"><dt className="text-ink-soft">Connection</dt><dd className="font-semibold text-ink">{page.fbConnected ? "Connected through Facebook" : page.connectState !== "not-connected" ? "Marked connected by hand — not through Facebook yet" : "Not connected yet"}</dd></div>
                    <div className="flex items-baseline justify-between gap-4 py-3"><dt className="text-ink-soft">Approval</dt><dd className="font-semibold capitalize text-ink">{page.status || "active"}</dd></div>
                    <div className="flex items-baseline justify-between gap-4 py-3"><dt className="text-ink-soft">Ownership</dt><dd className="font-semibold text-ink">{page.fbConnected ? "Proven through Facebook" : "Not proven yet"}</dd></div>
                  </dl>
                  {!page.fbConnected && (
                    <p className="mt-2 rounded-[10px] bg-mist px-3.5 py-2.5 text-[13.5px] leading-relaxed text-ink-soft">
                      Every Page starts <strong className="text-ink">unverified</strong>. Connecting through Facebook below is the proof — only a Page admin can complete it, so the moment it connects, Facebook itself has confirmed this Page is yours and it becomes verified.
                    </p>
                  )}
                  {!page.fbConnected ? (
                    <>
                      {page.connectState !== "not-connected" && (
                        <p className="mt-3 rounded-[10px] border border-warn px-3.5 py-2.5 text-[13px] font-semibold text-ink">
                          This Page is only marked connected by hand — Facebook is not connected yet, so the agent
                          cannot really receive or send messages. Connect through Facebook to make it real.
                        </p>
                      )}
                      <button onClick={onFacebook} disabled={fbBusy} className="mt-4 rounded-[10px] bg-accent px-5 py-2.5 text-[14.5px] font-bold text-accent-ink hover:opacity-90 disabled:opacity-50">
                        {fbBusy ? "Opening Facebook…" : "Connect with Facebook"}
                      </button>
                      <p className="mt-2 max-w-[56ch] text-[12.5px] leading-relaxed text-ink-faint">
                        You approve on Facebook&apos;s own page — we never see your password. Approving also
                        proves the Page is yours, so the verification code step is skipped.
                      </p>
                      {page.connectState === "not-connected" && (
                        <button onClick={onConnect} disabled={connectBusy} className="mt-3 text-[13px] font-semibold text-ink-soft underline decoration-line underline-offset-4 hover:text-ink disabled:opacity-50">
                          {connectBusy ? "Working…" : "Or mark as connected manually"}
                        </button>
                      )}
                    </>
                  ) : (
                    <p className="mt-3 text-[14px] font-semibold text-good">Connected through Facebook. Your agent can work on this Page.</p>
                  )}

                  {/* Courier — the Page's own Steadfast account */}
                  <div className="mt-6 border-t border-line pt-5">
                    <h3 className="text-[14px] font-extrabold text-navy-deep">Delivery courier — Steadfast</h3>
                    <p className="mt-1 max-w-[60ch] text-[13.5px] leading-relaxed text-ink-soft">
                      Connect your own Steadfast merchant account and you can book a parcel straight from an
                      order, with live tracking. Your keys stay on our server, and COD money settles to
                      <strong className="text-ink"> your</strong> account — never to us.
                    </p>
                    {page.courierConnected ? (
                      <div className="mt-3 flex flex-wrap items-center gap-3">
                        <span className="text-[14px] font-semibold text-good">Steadfast connected</span>
                        <button onClick={onDisconnectCourier} disabled={courierBusy} className="rounded-[10px] border border-line px-3.5 py-2 text-[13px] font-bold text-bad disabled:opacity-50">
                          Disconnect
                        </button>
                      </div>
                    ) : (
                      <div className="mt-3 grid max-w-[560px] gap-3">
                        <div>
                          <label className={labelCls} htmlFor="ck-api">Steadfast Api-Key</label>
                          <input id="ck-api" type="password" value={courierKeys.apiKey} onChange={(e) => setCourierKeys({ ...courierKeys, apiKey: e.target.value })} className={inputCls} placeholder="From Steadfast panel → Integrations / API" autoComplete="off" />
                        </div>
                        <div>
                          <label className={labelCls} htmlFor="ck-secret">Steadfast Secret-Key</label>
                          <input id="ck-secret" type="password" value={courierKeys.secretKey} onChange={(e) => setCourierKeys({ ...courierKeys, secretKey: e.target.value })} className={inputCls} autoComplete="off" />
                        </div>
                        <div>
                          <button onClick={onSaveCourier} disabled={courierBusy || !courierKeys.apiKey.trim() || !courierKeys.secretKey.trim()} className="rounded-[10px] bg-accent px-5 py-2.5 text-[14px] font-bold text-accent-ink hover:opacity-90 disabled:opacity-50">
                            {courierBusy ? "Checking your keys…" : "Connect Steadfast"}
                          </button>
                          <p className="mt-2 text-[12.5px] text-ink-faint">We check the keys with Steadfast before saving — wrong keys are refused, not stored.</p>
                        </div>
                      </div>
                    )}
                  </div>
                </section>
              )}

              {step === "teach" && (
                <section className="rounded-2xl border border-line bg-panel px-4 py-4 sm:px-6 sm:py-5">
                  <div className="flex flex-wrap items-baseline gap-3">
                    <h2 className="text-[16px] font-extrabold text-navy-deep">Teach {page.name}</h2>
                    <span className="text-[13px] text-ink-soft">
                      <span className="tnum font-semibold text-ink">{products.length}</span> products · <span className="tnum font-semibold text-ink">{examples.length}</span> taught answers ·{" "}
                      <span className="tnum font-semibold text-ink">BDT {cfg.deliveryInside}</span> delivery inside
                    </span>
                  </div>

                  {/* Say hello */}
                  <h3 className="mt-6 text-[14px] font-extrabold text-navy-deep">Say hello</h3>
                  <div className="mt-2 grid gap-4 sm:grid-cols-2">
                    <div className="sm:col-span-2">
                      <label className={labelCls} htmlFor="welcome">Welcome message — the first thing a customer sees</label>
                      <textarea id="welcome" rows={2} value={cfg.welcome} onChange={(e) => setC("welcome", e.target.value)} className={inputCls} />
                    </div>
                    <div>
                      <label className={labelCls} htmlFor="hours">Shop hours</label>
                      <input id="hours" value={cfg.hours} onChange={(e) => setC("hours", e.target.value)} className={inputCls} placeholder="e.g. 9am – 10pm" />
                    </div>
                    <div>
                      <label className={labelCls} htmlFor="handover">Your phone (when the agent hands a customer to you)</label>
                      <input id="handover" value={cfg.handoverPhone || ""} onChange={(e) => setC("handoverPhone", e.target.value)} className={inputCls} placeholder="01XXXXXXXXX" />
                    </div>
                  </div>

                  {/* Products */}
                  <h3 className="mt-7 border-t border-line pt-5 text-[14px] font-extrabold text-navy-deep">What you sell</h3>
                  <div className="mt-3 rounded-[10px] bg-mist px-4 py-3.5">
                    <label className={labelCls} htmlFor="paste-products">Add many at once — paste your price list</label>
                    <textarea id="paste-products" rows={3} value={pasteText} onChange={(e) => setPasteText(e.target.value)} className={inputCls} placeholder={"One product per line, with its price:\nCotton Kurti — ৳1,250, stock 20\nHijab Georgette 450 taka"} />
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <button type="button" onClick={onParsePaste} disabled={pasteBusy || !pasteText.trim()} className="rounded-[10px] bg-accent px-4 py-2 text-[13.5px] font-bold text-accent-ink hover:opacity-90 disabled:opacity-50">
                        {pasteBusy ? "Reading…" : "Read products"}
                      </button>
                      <span className="text-[12.5px] text-ink-faint">We read name, price, old price, stock, sizes and colours. Anything unclear is left for you to add by hand — never guessed.</span>
                    </div>
                  </div>
                  {products.length === 0 ? (
                    <p className="mt-2 text-[14px] text-ink-soft">No products yet. Add your first product below — the agent can only sell what it knows.</p>
                  ) : (
                    <ul className="mt-2 divide-y divide-line">
                      {products.map((p, i) => (
                        <li key={p.ID} className="grid items-end gap-3 py-3 sm:grid-cols-[1fr_110px_90px_auto]">
                          <div>
                            <label className={labelCls}>Name</label>
                            <input value={p.Name} onChange={(e) => { setProducts((ps) => ps.map((x, j) => (j === i ? { ...x, Name: e.target.value } : x))); touch(); }} className={inputCls} />
                          </div>
                          <div>
                            <label className={labelCls}>Price (BDT)</label>
                            <input type="number" min={0} value={p.Price} onChange={(e) => { setProducts((ps) => ps.map((x, j) => (j === i ? { ...x, Price: Number(e.target.value) || 0 } : x))); touch(); }} className={`${inputCls} tnum`} />
                          </div>
                          <div>
                            <label className={labelCls}>Stock</label>
                            <input type="number" min={0} value={p.Stock} onChange={(e) => { setProducts((ps) => ps.map((x, j) => (j === i ? { ...x, Stock: Number(e.target.value) || 0 } : x))); touch(); }} className={`${inputCls} tnum`} />
                          </div>
                          <button type="button" onClick={() => { setProducts((ps) => ps.filter((_, j) => j !== i)); touch(); }} className="rounded-[10px] border border-line px-3 py-2.5 text-[13px] font-bold text-bad">Remove</button>
                          <div className="grid grid-cols-2 gap-3 sm:col-span-4 sm:grid-cols-3">
                            <div><label className={labelCls}>Old price (BDT, optional)</label><input type="number" min={0} value={p.OldPrice || ""} onChange={(e) => { setProducts((ps) => ps.map((x, j) => (j === i ? { ...x, OldPrice: Number(e.target.value) || undefined } : x))); touch(); }} className={`${inputCls} tnum`} /></div>
                            <div><label className={labelCls}>Sizes (comma separated)</label><input value={p.Size} onChange={(e) => { setProducts((ps) => ps.map((x, j) => (j === i ? { ...x, Size: e.target.value } : x))); touch(); }} className={inputCls} placeholder="M, L, XL" /></div>
                            <div><label className={labelCls}>Colors (comma separated)</label><input value={p.Color} onChange={(e) => { setProducts((ps) => ps.map((x, j) => (j === i ? { ...x, Color: e.target.value } : x))); touch(); }} className={inputCls} placeholder="Black, Maroon" /></div>
                          </div>
                          <div className="grid grid-cols-2 gap-3 sm:col-span-4 sm:grid-cols-3">
                            <div><label className={labelCls}>Photo link (for your shop page)</label><input value={p.Photo || ""} onChange={(e) => { setProducts((ps) => ps.map((x, j) => (j === i ? { ...x, Photo: e.target.value } : x))); touch(); }} className={inputCls} placeholder="https://…" /></div>
                            <div><label className={labelCls}>Wholesale price (BDT, optional)</label><input type="number" min={0} value={p.WholesalePrice || ""} onChange={(e) => { setProducts((ps) => ps.map((x, j) => (j === i ? { ...x, WholesalePrice: Number(e.target.value) || undefined } : x))); touch(); }} className={`${inputCls} tnum`} /></div>
                            <div><label className={labelCls}>Wholesale min. pieces (MOQ)</label><input type="number" min={1} value={p.MOQ || ""} onChange={(e) => { setProducts((ps) => ps.map((x, j) => (j === i ? { ...x, MOQ: Number(e.target.value) || undefined } : x))); touch(); }} className={`${inputCls} tnum`} placeholder="12" /></div>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                  <div className="mt-3 rounded-[10px] bg-mist px-4 py-3.5">
                    <div className="grid gap-3 sm:grid-cols-[1fr_110px_90px_auto] sm:items-end">
                      <div><label className={labelCls}>Product name</label><input value={np.Name} onChange={(e) => setNp({ ...np, Name: e.target.value })} className={inputCls} placeholder="e.g. Cotton Kurti" /></div>
                      <div><label className={labelCls}>Price (BDT)</label><input type="number" min={0} value={np.Price} onChange={(e) => setNp({ ...np, Price: e.target.value })} className={`${inputCls} tnum`} /></div>
                      <div><label className={labelCls}>Stock</label><input type="number" min={0} value={np.Stock} onChange={(e) => setNp({ ...np, Stock: e.target.value })} className={`${inputCls} tnum`} /></div>
                      <button
                        type="button"
                        disabled={!newProductReady}
                        onClick={() => { setProducts((ps) => [...ps, { ID: `p-${Date.now().toString(36)}`, Name: np.Name.trim(), Price: Number(np.Price) || 0, OldPrice: Number(np.OldPrice) || undefined, Size: np.Size, Color: np.Color, Stock: Number(np.Stock) || 0 }]); setNp({ Name: "", Price: "", OldPrice: "", Size: "", Color: "", Stock: "" }); touch(); }}
                        className="rounded-[10px] bg-accent px-4 py-2.5 text-[14px] font-bold text-accent-ink hover:opacity-90 disabled:opacity-50"
                      >
                        Add
                      </button>
                    </div>
                    <div className="mt-2 grid gap-3 sm:grid-cols-3">
                      <div><label className={labelCls}>Old price (optional)</label><input type="number" min={0} value={np.OldPrice} onChange={(e) => setNp({ ...np, OldPrice: e.target.value })} className={`${inputCls} tnum`} /></div>
                      <div><label className={labelCls}>Sizes</label><input value={np.Size} onChange={(e) => setNp({ ...np, Size: e.target.value })} className={inputCls} placeholder="M, L, XL" /></div>
                      <div><label className={labelCls}>Colors</label><input value={np.Color} onChange={(e) => setNp({ ...np, Color: e.target.value })} className={inputCls} placeholder="Black, Maroon" /></div>
                    </div>
                    {!newProductReady && <p className="mt-2 text-[12.5px] text-ink-faint">Write the product name and its price — then Add wakes up.</p>}
                  </div>

                  {/* Shop profile */}
                  <h3 className="mt-7 border-t border-line pt-5 text-[14px] font-extrabold text-navy-deep">Shop profile</h3>
                  <p className="mt-1 text-[13.5px] text-ink-soft">When a customer asks where your shop is or how to reach you, the agent answers with exactly this — it never invents an address or a number.</p>
                  <div className="mt-2 grid gap-4 sm:grid-cols-2">
                    <div className="sm:col-span-2"><label className={labelCls}>Shop address</label><input value={cfg.businessAddress || ""} onChange={(e) => setC("businessAddress", e.target.value)} className={inputCls} placeholder="e.g. House 12, Road 5, Dhanmondi, Dhaka" /></div>
                    <div><label className={labelCls}>Shop phone</label><input value={cfg.businessPhone || ""} onChange={(e) => setC("businessPhone", e.target.value)} className={`${inputCls} tnum`} placeholder="01XXXXXXXXX" /></div>
                    <div><label className={labelCls}>Website (optional)</label><input value={cfg.website || ""} onChange={(e) => setC("website", e.target.value)} className={inputCls} placeholder="https://…" /></div>
                  </div>

                  {/* Shop look */}
                  <h3 className="mt-7 border-t border-line pt-5 text-[14px] font-extrabold text-navy-deep">Shop look</h3>
                  <p className="mt-1 text-[13.5px] text-ink-soft">Your public shop page — the one customers open at your shop address — dressed your way. Saved with the rest of Teach; customers see it the next time the shop loads.</p>
                  <div className="mt-2 grid gap-4 sm:grid-cols-2">
                    <div><label className={labelCls}>Shop tagline (hero line)</label><input value={cfg.shopTagline || ""} onChange={(e) => setC("shopTagline", e.target.value)} className={inputCls} placeholder="e.g. Home & decor for every Bangladeshi home" /></div>
                    <div><label className={labelCls}>Hero cover photo link (optional)</label><input value={cfg.shopCover || ""} onChange={(e) => setC("shopCover", e.target.value)} className={inputCls} placeholder="https://…" /></div>
                  </div>
                  <div className="mt-4 space-y-3.5">
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="text-[14px] font-semibold text-ink">Accent colour</span>
                      <span className="ml-auto flex items-center gap-2">
                        {([["navy", "#0b5cad", "Navy"], ["emerald", "#0e7a4f", "Emerald"], ["rose", "#be3455", "Rose"], ["amber", "#b45309", "Amber"], ["violet", "#6d4fc2", "Violet"]] as const).map(([key, hex, name]) => {
                          const on = (cfg.shopAccent || "navy") === key;
                          return (
                            <button key={key} type="button" title={name} aria-label={`Accent ${name}`} aria-pressed={on} onClick={() => setC("shopAccent", key)}
                              className="h-9 w-9 rounded-full transition hover:scale-105"
                              style={{ background: hex, boxShadow: on ? `0 0 0 2px var(--panel), 0 0 0 4.5px ${hex}` : undefined }} />
                          );
                        })}
                        <span className="w-14 text-[13px] font-semibold capitalize text-ink-soft">{cfg.shopAccent || "navy"}</span>
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="text-[14px] font-semibold text-ink">Hero style</span>
                      <span className="ml-auto"><Seg value={cfg.shopHeroStyle || "cover"} options={[{ v: "cover", label: "Cover band" }, { v: "clean", label: "Clean" }]} onChange={(v) => setC("shopHeroStyle", v)} /></span>
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="text-[14px] font-semibold text-ink">Product card style</span>
                      <span className="ml-auto"><Seg value={cfg.shopCardStyle || "soft"} options={[{ v: "soft", label: "Soft" }, { v: "sharp", label: "Sharp" }, { v: "minimal", label: "Minimal" }, { v: "bazaar", label: "Bazaar list" }]} onChange={(v) => setC("shopCardStyle", v)} /></span>
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="text-[14px] font-semibold text-ink">Product photo shape</span>
                      <span className="ml-auto"><Seg value={cfg.shopPhotoShape || "portrait"} options={[{ v: "portrait", label: "Portrait" }, { v: "square", label: "Square" }]} onChange={(v) => setC("shopPhotoShape", v)} /></span>
                    </div>
                  </div>

                  {/* Delivery & payment */}
                  <h3 className="mt-7 border-t border-line pt-5 text-[14px] font-extrabold text-navy-deep">Delivery &amp; payment</h3>
                  <div className="mt-2 grid gap-4 sm:grid-cols-2">
                    <div><label className={labelCls}>Delivery charge — inside the city (BDT)</label><input type="number" min={0} value={cfg.deliveryInside} onChange={(e) => setC("deliveryInside", Number(e.target.value) || 0)} className={`${inputCls} tnum`} /></div>
                    <div><label className={labelCls}>Delivery charge — outside (BDT)</label><input type="number" min={0} value={cfg.deliveryOutside} onChange={(e) => setC("deliveryOutside", Number(e.target.value) || 0)} className={`${inputCls} tnum`} /></div>
                    <div><label className={labelCls}>Delivery time — inside</label><input value={cfg.deliveryEtaInside || ""} onChange={(e) => setC("deliveryEtaInside", e.target.value)} className={inputCls} placeholder="e.g. 24 hours" /></div>
                    <div><label className={labelCls}>Delivery time — outside</label><input value={cfg.deliveryEtaOutside || ""} onChange={(e) => setC("deliveryEtaOutside", e.target.value)} className={inputCls} placeholder="e.g. 2–3 days" /></div>
                    <div><label className={labelCls}>Advance for outside orders (BDT)</label><input type="number" min={0} value={cfg.advanceOutside || 0} onChange={(e) => setC("advanceOutside", Number(e.target.value) || 0)} className={`${inputCls} tnum`} /></div>
                    <div><label className={labelCls}>bKash number</label><input value={cfg.bkashNumber || ""} onChange={(e) => setC("bkashNumber", e.target.value)} className={`${inputCls} tnum`} placeholder="01XXXXXXXXX" /></div>
                    <div className="sm:col-span-2"><label className={labelCls}>bKash rule (what the agent tells customers)</label><input value={cfg.bkashRule || ""} onChange={(e) => setC("bkashRule", e.target.value)} className={inputCls} placeholder="e.g. Send money only, no cash-in" /></div>
                  </div>

                  {/* Offers & rules */}
                  <h3 className="mt-7 border-t border-line pt-5 text-[14px] font-extrabold text-navy-deep">Offers &amp; rules</h3>
                  <div className="mt-2 space-y-4">
                    <div className="flex items-center gap-3">
                      <Toggle on={cfg.discountAllowed} label="Discounts allowed" onClick={() => setC("discountAllowed", !cfg.discountAllowed)} />
                      <span className="text-[14px] font-semibold text-ink">The agent may offer discounts</span>
                      {cfg.discountAllowed && (
                        <span className="ml-auto flex items-center gap-2 text-[13.5px] text-ink-soft">up to
                          <input type="number" min={0} max={90} value={cfg.maxDiscountPct || 0} onChange={(e) => setC("maxDiscountPct", Number(e.target.value) || 0)} className="tnum w-20 rounded-[10px] border border-line bg-panel px-2.5 py-1.5 text-right text-[14px] text-ink outline-none focus:border-accent" />%
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="text-[14px] font-semibold text-ink">When a customer bargains</span>
                      <span className="ml-auto"><Seg value={cfg.negotiationStyle || "fixed"} options={[{ v: "fixed", label: "Price is fixed" }, { v: "flexible", label: "Can come down a little" }]} onChange={(v) => setC("negotiationStyle", v)} /></span>
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div><label className={labelCls}>Free delivery above (BDT, 0 = never)</label><input type="number" min={0} value={cfg.freeDeliveryAbove || 0} onChange={(e) => setC("freeDeliveryAbove", Number(e.target.value) || 0)} className={`${inputCls} tnum`} /></div>
                      <div><label className={labelCls}>Minimum order (BDT, 0 = none)</label><input type="number" min={0} value={cfg.minOrder || 0} onChange={(e) => setC("minOrder", Number(e.target.value) || 0)} className={`${inputCls} tnum`} /></div>
                    </div>
                    <div>
                      <label className={labelCls}>Return policy — said in your words</label>
                      <textarea rows={2} value={cfg.returnPolicy || ""} onChange={(e) => setC("returnPolicy", e.target.value)} className={inputCls} placeholder="e.g. Damaged product hole 7 diner moddhe change kore deya hobe" />
                    </div>
                    <div>
                      <label className={labelCls}>Topics the agent must never discuss (comma separated)</label>
                      <input value={(cfg.guardrailTopics || []).join(", ")} onChange={(e) => setC("guardrailTopics", e.target.value.split(",").map((w) => w.trim()).filter(Boolean))} className={inputCls} placeholder="e.g. politics, competitor names" />
                      <p className="mt-1 text-[12.5px] text-ink-faint">If a customer brings one of these up, the agent does not argue — it hands the chat to you at once.</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <Toggle on={Boolean(cfg.upsell)} label="Suggest one more item" onClick={() => setC("upsell", !cfg.upsell)} />
                      <span className="text-[14px] font-semibold text-ink">Agent may suggest one more item before checkout</span>
                    </div>
                  </div>

                  {/* Wholesale */}
                  <h3 className="mt-7 border-t border-line pt-5 text-[14px] font-extrabold text-navy-deep">Wholesale catalogue</h3>
                  <p className="mt-1 max-w-[62ch] text-[13.5px] leading-relaxed text-ink-soft">
                    Your shop page also has a wholesale view that only opens with a code you give to resellers.
                    Set each product&apos;s wholesale price and minimum pieces above; set the shared deal terms here.
                    Your shop link: <span className="font-semibold text-ink">pazebook-frontend.vercel.app/{page.id}/shop</span>
                  </p>
                  <div className="mt-3 flex items-center gap-3">
                    <Toggle on={Boolean(cfg.wholesaleEnabled)} label="Wholesale catalogue" onClick={() => setC("wholesaleEnabled", !cfg.wholesaleEnabled)} />
                    <span className="text-[14px] font-semibold text-ink">Wholesale view is on</span>
                  </div>
                  <div className="mt-3 grid gap-4 sm:grid-cols-2">
                    <div><label className={labelCls}>Payment method</label><input value={cfg.wholesalePayment || ""} onChange={(e) => setC("wholesalePayment", e.target.value)} className={inputCls} placeholder="bKash / bank transfer" /></div>
                    <div><label className={labelCls}>Advance payment (%)</label><input type="number" min={0} max={100} value={cfg.wholesaleAdvancePct ?? ""} onChange={(e) => setC("wholesaleAdvancePct", Number(e.target.value) || 0)} className={`${inputCls} tnum`} placeholder="30" /></div>
                    <div><label className={labelCls}>Wholesale delivery time</label><input value={cfg.wholesaleDeliveryTime || ""} onChange={(e) => setC("wholesaleDeliveryTime", e.target.value)} className={inputCls} placeholder="3–5 days" /></div>
                    <div><label className={labelCls}>Deal condition / terms</label><input value={cfg.wholesaleTerms || ""} onChange={(e) => setC("wholesaleTerms", e.target.value)} className={inputCls} placeholder="No return on wholesale orders" /></div>
                  </div>
                  <div className="mt-3 flex max-w-[560px] flex-wrap items-end gap-2">
                    <div className="grow">
                      <label className={labelCls} htmlFor="ws-code">Wholesale code (set or change)</label>
                      <input id="ws-code" value={wsCode} onChange={(e) => setWsCode(e.target.value)} className={inputCls} placeholder="e.g. TAAG-W" autoComplete="off" />
                    </div>
                    <button onClick={onSetWsCode} disabled={wsCodeBusy || wsCode.trim().length < 4} className="rounded-[10px] border border-line px-4 py-2.5 text-[13.5px] font-bold text-ink hover:border-ink-faint disabled:opacity-50">
                      {wsCodeBusy ? "Saving…" : "Save code"}
                    </button>
                  </div>
                  <p className="mt-1.5 text-[12.5px] text-ink-faint">The code is stored locked (hashed) — we never show it back. Share it only with your resellers.</p>

                  {/* Taught answers */}
                  <h3 className="mt-7 border-t border-line pt-5 text-[14px] font-extrabold text-navy-deep">Answers you teach</h3>
                  <p className="mt-1 text-[13.5px] text-ink-soft">When a customer&apos;s words match a question here, the agent answers with your words — exactly, word for word.</p>
                  {examples.length > 0 && (
                    <ul className="mt-2 divide-y divide-line">
                      {examples.map((ex, i) => (
                        <li key={i} className="py-3">
                          <div className="grid gap-3 sm:grid-cols-[130px_1fr_auto]">
                            <select value={ex.Topic || "General"} onChange={(e) => { setExamples((es) => es.map((x, j) => (j === i ? { ...x, Topic: e.target.value } : x))); touch(); }} className={inputCls} aria-label="Topic">
                              {TOPICS.map((t) => (<option key={t} value={t}>{t}</option>))}
                            </select>
                            <input value={ex.Question} onChange={(e) => { setExamples((es) => es.map((x, j) => (j === i ? { ...x, Question: e.target.value } : x))); touch(); }} className={inputCls} placeholder="Customer asks…" aria-label="Question" />
                            <button type="button" onClick={() => { setExamples((es) => es.filter((_, j) => j !== i)); touch(); }} className="rounded-[10px] border border-line px-3 py-2.5 text-[13px] font-bold text-bad">Remove</button>
                          </div>
                          <textarea rows={2} value={ex.Answer} onChange={(e) => { setExamples((es) => es.map((x, j) => (j === i ? { ...x, Answer: e.target.value } : x))); touch(); }} className={`${inputCls} mt-2`} placeholder="The agent answers…" aria-label="Answer" />
                        </li>
                      ))}
                    </ul>
                  )}
                  <div className="mt-3 rounded-[10px] bg-mist px-4 py-3.5">
                    <div className="grid gap-3 sm:grid-cols-[130px_1fr]">
                      <select value={ne.Topic} onChange={(e) => setNe({ ...ne, Topic: e.target.value })} className={inputCls} aria-label="New answer topic">
                        {TOPICS.map((t) => (<option key={t} value={t}>{t}</option>))}
                      </select>
                      <input value={ne.Question} onChange={(e) => setNe({ ...ne, Question: e.target.value })} className={inputCls} placeholder="A situation or question customers bring…" />
                    </div>
                    <textarea rows={2} value={ne.Answer} onChange={(e) => setNe({ ...ne, Answer: e.target.value })} className={`${inputCls} mt-2`} placeholder="What the agent should say, in your words…" />
                    <div className="mt-2.5 flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={!ne.Question.trim() || !ne.Answer.trim()}
                        onClick={() => { setExamples((es) => [...es, { ...ne, Question: ne.Question.trim(), Answer: ne.Answer.trim() }]); setNe({ Question: "", Answer: "", Topic: ne.Topic }); touch(); }}
                        className="rounded-[10px] bg-accent px-4 py-2 text-[13.5px] font-bold text-accent-ink hover:opacity-90 disabled:opacity-50"
                      >
                        Add answer
                      </button>
                      <span className="text-[12.5px] text-ink-faint">Teach the same situation a few ways — customers ask in many ways.</span>
                    </div>
                    <div className="mt-3 border-t border-line pt-3">
                      <div className="text-[12.5px] font-semibold text-ink-soft">Start from a tricky-customer template:</div>
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {TRICK_TEMPLATES.map((t) => (
                          <button key={t.Question} type="button" onClick={() => setNe({ Question: t.Question, Answer: t.Answer, Topic: t.Topic })} className="rounded-full border border-line bg-panel px-3 py-1 text-[12.5px] font-semibold text-ink-soft hover:text-ink">
                            {t.Question.slice(18, 58)}…
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Voice */}
                  <h3 className="mt-7 border-t border-line pt-5 text-[14px] font-extrabold text-navy-deep">Your voice</h3>
                  <div className="mt-2 space-y-4">
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="text-[14px] font-semibold text-ink">Tone</span>
                      <span className="ml-auto"><Seg value={cfg.tone} options={[{ v: "friendly", label: "Friendly" }, { v: "formal", label: "Formal" }, { v: "short", label: "Short" }]} onChange={(v) => setC("tone", v)} /></span>
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="text-[14px] font-semibold text-ink">Reply length</span>
                      <span className="ml-auto"><Seg value={cfg.replyLength || "balanced"} options={[{ v: "short", label: "Short" }, { v: "balanced", label: "Balanced" }, { v: "detailed", label: "Detailed" }]} onChange={(v) => setC("replyLength", v)} /></span>
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="text-[14px] font-semibold text-ink">When the agent does not know</span>
                      <span className="ml-auto"><Seg value={cfg.fallbackMode || "knowledge-only"} options={[{ v: "knowledge-only", label: "Only what I taught" }, { v: "best-effort", label: "Try its best" }]} onChange={(v) => setC("fallbackMode", v)} /></span>
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="text-[14px] font-semibold text-ink">After hours</span>
                      <span className="ml-auto"><Seg value={cfg.afterHoursMode || "agent"} options={[{ v: "agent", label: "Agent keeps working" }, { v: "collect", label: "Take the message" }, { v: "notice", label: "Send closed notice" }]} onChange={(v) => setC("afterHoursMode", v)} /></span>
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="text-[14px] font-semibold text-ink">When the agent replies</span>
                      <span className="ml-auto"><Seg value={cfg.replyMode || "always"} options={[{ v: "always", label: "Always" }, { v: "after-hours", label: "After-hours only" }, { v: "first-reply", label: "First reply only" }]} onChange={(v) => setC("replyMode", v)} /></span>
                    </div>
                    <p className="-mt-1 text-[12.5px] leading-relaxed text-ink-faint">After-hours only: while your shop is open, your team answers and the agent stays silent. First reply only: the agent greets each customer once, then your team continues. A customer in the middle of an order is never cut off.</p>
                    <div>
                      <label className={labelCls}>Closed days — holidays (dates, comma separated)</label>
                      <input value={(cfg.holidays || []).join(", ")} onChange={(e) => setC("holidays", e.target.value.split(",").map((w) => w.trim()).filter(Boolean))} className={`${inputCls} tnum`} placeholder="2026-12-25, 2027-03-26" />
                      <p className="mt-1 text-[12.5px] text-ink-faint">On these dates the shop counts as closed all day, whatever the hours say. Use year-month-day.</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <Toggle on={Boolean(cfg.emojiUse)} label="Use emoji" onClick={() => setC("emojiUse", !cfg.emojiUse)} />
                      <span className="text-[14px] font-semibold text-ink">Agent may use a little emoji</span>
                    </div>
                  </div>

                  {/* Save bar */}
                  <div className="sticky bottom-[84px] mt-7 sm:bottom-3 flex flex-wrap items-center gap-3 rounded-[10px] border border-line bg-panel px-4 py-3 shadow-[0_2px_10px_rgba(0,0,0,0.05)]">
                    <span className="text-[13px] text-ink-soft">{dirty ? "You have unsaved changes — the agent still uses the old teaching." : "Everything here is saved. The agent uses exactly this."}</span>
                    <button onClick={saveTeach} disabled={!dirty || saving} className="ml-auto rounded-[10px] bg-accent px-5 py-2.5 text-[14px] font-bold text-accent-ink hover:opacity-90 disabled:opacity-50">
                      {saving ? "Saving…" : "Save teaching"}
                    </button>
                  </div>
                </section>
              )}

              {step === "website" && (
                <section className="rounded-2xl border border-line bg-panel px-4 py-4 sm:px-6 sm:py-5">
                  <h2 className="text-[16px] font-extrabold text-navy-deep">Your shop website</h2>
                  <p className="mt-0.5 text-[13.5px] text-ink-soft">
                    This is your public shop — customers open it at <span className="font-semibold text-ink">{page.id}.gomostha.com</span>. Dress it your way; the preview follows as you choose.
                  </p>
                  <div className="mt-4 grid items-start gap-6 lg:grid-cols-[1fr_290px]">
                    <div>
                      {/* Shop type */}
                      <h3 className="text-[14px] font-extrabold text-navy-deep">What kind of shop is this?</h3>
                      <p className="mt-1 text-[13.5px] text-ink-soft">Each trade shows its goods differently — pick yours and the catalogue changes its clothes.</p>
                      <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                        {SHOP_TYPES.map((t) => {
                          const on = (cfg.shopType || "general") === t.id;
                          return (
                            <button key={t.id} type="button" onClick={() => setC("shopType", t.id as PPageConfig["shopType"])} aria-pressed={on}
                              className={`rounded-[12px] border px-3.5 py-3 text-left transition ${on ? "border-accent bg-mist" : "border-line bg-panel hover:border-ink-faint"}`}>
                              <span className="block text-[14px] font-bold text-ink">{t.name}</span>
                              <span className="mt-0.5 block text-[12.5px] leading-snug text-ink-soft">{t.blurb}</span>
                            </button>
                          );
                        })}
                      </div>

                      {/* Look */}
                      <h3 className="mt-7 border-t border-line pt-5 text-[14px] font-extrabold text-navy-deep">Hero &amp; colours</h3>
                      <div className="mt-2 grid gap-4 sm:grid-cols-2">
                        <div><label className={labelCls}>Shop tagline (hero line)</label><input value={cfg.shopTagline || ""} onChange={(e) => setC("shopTagline", e.target.value)} className={inputCls} placeholder="e.g. Home & decor for every Bangladeshi home" /></div>
                        <div><label className={labelCls}>Hero cover photo link (optional)</label><input value={cfg.shopCover || ""} onChange={(e) => setC("shopCover", e.target.value)} className={inputCls} placeholder="https://…" /></div>
                      </div>
                      <div className="mt-4 space-y-3.5">
                        <div className="flex flex-wrap items-center gap-3">
                          <span className="text-[14px] font-semibold text-ink">Hero &amp; button colour</span>
                          <span className="ml-auto flex items-center gap-2">
                            {([["navy", "#0b5cad", "Navy"], ["emerald", "#0e7a4f", "Emerald"], ["rose", "#be3455", "Rose"], ["amber", "#b45309", "Amber"], ["violet", "#6d4fc2", "Violet"]] as const).map(([key, hex, name]) => {
                              const on = (cfg.shopAccent || "navy") === key;
                              return (
                                <button key={key} type="button" title={name} aria-label={`Accent ${name}`} aria-pressed={on} onClick={() => setC("shopAccent", key)}
                                  className="h-9 w-9 rounded-full transition hover:scale-105"
                                  style={{ background: hex, boxShadow: on ? `0 0 0 2px var(--panel), 0 0 0 4.5px ${hex}` : undefined }} />
                              );
                            })}
                            <span className="w-14 text-[13px] font-semibold capitalize text-ink-soft">{cfg.shopAccent || "navy"}</span>
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-3">
                          <span className="text-[14px] font-semibold text-ink">Hero style</span>
                          <span className="ml-auto"><Seg value={cfg.shopHeroStyle || "cover"} options={[{ v: "cover", label: "Cover band" }, { v: "clean", label: "Clean" }]} onChange={(v) => setC("shopHeroStyle", v)} /></span>
                        </div>
                        <div className="flex flex-wrap items-center gap-3">
                          <span className="text-[14px] font-semibold text-ink">Product card style</span>
                          <span className="ml-auto"><Seg value={cfg.shopCardStyle || "soft"} options={[{ v: "soft", label: "Soft" }, { v: "sharp", label: "Sharp" }, { v: "minimal", label: "Minimal" }, { v: "bazaar", label: "Bazaar list" }]} onChange={(v) => setC("shopCardStyle", v)} /></span>
                        </div>
                        <div className="flex flex-wrap items-center gap-3">
                          <span className="text-[14px] font-semibold text-ink">Product photo shape</span>
                          <span className="ml-auto"><Seg value={cfg.shopPhotoShape || "portrait"} options={[{ v: "portrait", label: "Portrait" }, { v: "square", label: "Square" }]} onChange={(v) => setC("shopPhotoShape", v)} /></span>
                        </div>
                        <p className="text-[12.5px] text-ink-faint">Some trades dress their own cards — clothes always use tall photos, grocery always uses list cards — whatever you pick here.</p>
                      </div>

                      {/* Delivery information */}
                      <h3 className="mt-7 border-t border-line pt-5 text-[14px] font-extrabold text-navy-deep">Delivery information</h3>
                      <p className="mt-1 text-[13.5px] text-ink-soft">Shown on your shop and told to customers by the agent — one truth, kept in one place.</p>
                      <div className="mt-2 grid gap-4 sm:grid-cols-2">
                        <div><label className={labelCls}>Delivery charge — inside the city (BDT)</label><input type="number" min={0} value={cfg.deliveryInside} onChange={(e) => setC("deliveryInside", Number(e.target.value) || 0)} className={`${inputCls} tnum`} /></div>
                        <div><label className={labelCls}>Delivery charge — outside (BDT)</label><input type="number" min={0} value={cfg.deliveryOutside} onChange={(e) => setC("deliveryOutside", Number(e.target.value) || 0)} className={`${inputCls} tnum`} /></div>
                        <div><label className={labelCls}>Delivery time — inside</label><input value={cfg.deliveryEtaInside || ""} onChange={(e) => setC("deliveryEtaInside", e.target.value)} className={inputCls} placeholder="e.g. 24 hours" /></div>
                        <div><label className={labelCls}>Delivery time — outside</label><input value={cfg.deliveryEtaOutside || ""} onChange={(e) => setC("deliveryEtaOutside", e.target.value)} className={inputCls} placeholder="e.g. 2–3 days" /></div>
                        <div><label className={labelCls}>Free delivery above (BDT, 0 = never)</label><input type="number" min={0} value={cfg.freeDeliveryAbove || 0} onChange={(e) => setC("freeDeliveryAbove", Number(e.target.value) || 0)} className={`${inputCls} tnum`} /></div>
                        <div><label className={labelCls}>Minimum order (BDT, 0 = none)</label><input type="number" min={0} value={cfg.minOrder || 0} onChange={(e) => setC("minOrder", Number(e.target.value) || 0)} className={`${inputCls} tnum`} /></div>
                      </div>
                    </div>

                    {/* Live preview */}
                    <div className="lg:sticky lg:top-4">
                      <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-faint">Live preview</p>
                      <ShopPreview
                        name={page.name}
                        tagline={cfg.shopTagline || page.description || ""}
                        accent={cfg.shopAccent || "navy"}
                        heroStyle={cfg.shopHeroStyle || "cover"}
                        cardStyle={cfg.shopCardStyle || "soft"}
                        photoShape={cfg.shopPhotoShape || "portrait"}
                        type={cfg.shopType || "general"}
                        products={products}
                      />
                    </div>
                  </div>

                  {/* Save bar */}
                  <div className="sticky bottom-[84px] mt-7 flex flex-wrap items-center gap-3 rounded-[10px] border border-line bg-panel px-4 py-3 shadow-[0_2px_10px_rgba(0,0,0,0.05)] sm:bottom-3">
                    <span className="text-[13px] text-ink-soft">{dirty ? "You have unsaved changes — your shop still wears the old look." : "Everything here is saved. Your shop wears exactly this."}</span>
                    <button onClick={saveTeach} disabled={!dirty || saving} className="ml-auto rounded-[10px] bg-accent px-5 py-2.5 text-[14px] font-bold text-accent-ink hover:opacity-90 disabled:opacity-50">
                      {saving ? "Saving…" : "Save website settings"}
                    </button>
                  </div>
                </section>
              )}

              {step === "choose" && (
                <section className="rounded-2xl border border-line bg-panel px-4 py-4 sm:px-6 sm:py-5">
                  <h2 className="text-[16px] font-extrabold text-navy-deep">Choose the agent&apos;s jobs</h2>
                  <p className="mt-0.5 text-[13.5px] text-ink-soft">Each switch saves at once. Turn on only what you want the agent to do.</p>
                  <ul className="mt-2 divide-y divide-line">
                    {CAPABILITIES.map((c) => {
                      const on = Boolean(caps[c.key]);
                      return (
                        <li key={c.key} className="flex items-center gap-3 py-3.5">
                          <span className="min-w-0 flex-1">
                            <span className="block text-[14.5px] font-semibold text-ink">{c.name}</span>
                            <span className="block text-[13px] leading-relaxed text-ink-soft">{c.blurb}</span>
                          </span>
                          <Toggle on={on} label={c.name} busy={capBusy === c.key} onClick={() => onCapability(c.key)} />
                          <span className="w-8 text-[12.5px] font-semibold text-ink-faint">{on ? "On" : "Off"}</span>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              )}

              {step === "test" && (
                <section className="rounded-2xl border border-line bg-panel px-4 py-4 sm:px-6 sm:py-5">
                  <h2 className="text-[16px] font-extrabold text-navy-deep">Test as a customer</h2>
                  <p className="mt-0.5 text-[13.5px] text-ink-soft">This is your real agent, with your real teaching. Orders placed here are test orders.</p>
                  <div className="mt-4 h-[480px]">
                    <SandboxChat page={page} />
                  </div>
                </section>
              )}

              {step === "live" && (
                <section className="rounded-2xl border border-line bg-panel px-4 py-4 sm:px-6 sm:py-5">
                  <div className="flex flex-wrap items-baseline gap-3">
                    <h2 className="text-[16px] font-extrabold text-navy-deep">Go live</h2>
                    <span className="tnum text-[13px] font-semibold text-ink-soft">{readiness.pct}% ready</span>
                  </div>
                  <ul className="mt-2 divide-y divide-line">
                    {readiness.items.map((it) => (
                      <li key={it.label} className="flex items-center gap-3 py-3 text-[14px]">
                        <span className={`flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-bold ${it.done ? "bg-accent text-accent-ink" : "border border-line text-ink-faint"}`}>{it.done ? "✓" : "·"}</span>
                        <span className={it.done ? "font-semibold text-ink" : "text-ink-soft"}>{it.label}</span>
                      </li>
                    ))}
                  </ul>
                  {page.status === "pending" && (
                    <p className="mt-3 rounded-[10px] bg-mist px-3.5 py-2.5 text-[13.5px] leading-relaxed text-ink-soft">
                      Your Page is still waiting for approval. You can teach and test everything now — the agent goes live as soon as the Page is approved.
                    </p>
                  )}
                  {cfg.agentStatus === "active" ? (
                    <>
                      <p className="mt-4 text-[14.5px] font-semibold text-good">Your agent is live on {page.name}.</p>
                      <button onClick={() => setStatus("paused")} className="mt-3 rounded-[10px] border border-line px-5 py-2.5 text-[14.5px] font-bold text-ink hover:border-ink-faint">Pause agent</button>
                    </>
                  ) : (
                    <button
                      onClick={() => setStatus("active")}
                      disabled={page.status === "pending" || (page.products.length ?? 0) === 0}
                      className="mt-4 rounded-[10px] bg-accent px-5 py-2.5 text-[14.5px] font-bold text-accent-ink hover:opacity-90 disabled:opacity-50"
                    >
                      Turn the agent on
                    </button>
                  )}
                  {page.status !== "pending" && (page.products.length ?? 0) === 0 && cfg.agentStatus !== "active" && (
                    <p className="mt-2 text-[12.5px] text-ink-faint">Teach at least one product first — the agent cannot sell an empty shop.</p>
                  )}
                </section>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
