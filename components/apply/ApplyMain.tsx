"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { applyForAgent, fetchFacebookConnectUrl, fetchPages, type PPage } from "@/api-service/api-service";
import { ApiError, getToken } from "@/api-service/interceptor";

const CATEGORIES = ["Fashion & clothing", "Food & sweets", "Gadgets & electronics", "Home & decor", "Beauty & care", "Other"];

type FormState = {
  name: string;
  email: string;
  password: string;
  phone: string;
  pageName: string;
  pageUrl: string;
  category: string;
};

/** Server field names → this form's field names. */
const SERVER_TO_FORM: Record<string, keyof FormState> = { ownerName: "name" };

export default function ApplyMain() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [form, setForm] = useState<FormState>({ name: "", email: "", password: "", phone: "", pageName: "", pageUrl: "", category: CATEGORIES[0] });
  const [errors, setErrors] = useState<Partial<Record<keyof FormState, string>>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [donePage, setDonePage] = useState<PPage | null>(null);
  const [fbBusy, setFbBusy] = useState(false);

  /* Returning from the Facebook verification (the OAuth callback sends
     the owner back to /apply?fb=...): report the outcome in plain words
     and reload their Page so the panel shows the true state. */
  useEffect(() => {
    const fb = searchParams.get("fb");
    if (!fb) return;
    if (fb === "connected") toast.success("Verified through Facebook — this Page is proven yours.");
    else if (fb === "nomatch") toast.error(`That Facebook account manages ${searchParams.get("pages") || "no"} other Page(s) — not this one. Log into Facebook as an admin of this Page and try again.`, { duration: 9000 });
    else if (fb === "dialog") toast.error(`Facebook refused the sign-in (code ${searchParams.get("code") || "?"}). Please try again.`, { duration: 9000 });
    else if (fb === "error") toast.error(`The connect broke at the "${searchParams.get("step") || "?"}" step${searchParams.get("why") ? `: ${searchParams.get("why")}` : ""}. Tell Muse exactly this and he will fix it.`, { duration: 12000 });
    else if (fb !== "off") toast.error("The Facebook verification did not finish. Please try again.");
    if (getToken()) {
      fetchPages().then((pages) => { if (pages[0]) setDonePage(pages[0]); }).catch(() => undefined);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function onVerify(pageId: string) {
    setFbBusy(true);
    try {
      const url = await fetchFacebookConnectUrl(pageId, "/apply");
      window.location.href = url;
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not open Facebook. Please try again.");
      setFbBusy(false);
    }
  }

  const set = (k: keyof FormState) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setForm((f) => ({ ...f, [k]: e.target.value }));
    setErrors((prev) => (prev[k] ? { ...prev, [k]: undefined } : prev));
  };

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setErrors({});
    try {
      const { page } = await applyForAgent({ ...form, email: form.email.trim() });
      toast.success("Your Page Agent workspace is ready");
      setDonePage(page);
    } catch (err) {
      if (err instanceof ApiError && err.fieldErrors) {
        const mapped: Partial<Record<keyof FormState, string>> = {};
        for (const [serverKey, msg] of Object.entries(err.fieldErrors)) {
          const formKey = SERVER_TO_FORM[serverKey] || (serverKey as keyof FormState);
          mapped[formKey] = msg;
        }
        setErrors(mapped);
        setError(err.message);
      } else {
        setError(err instanceof ApiError ? err.message : "Something went wrong. Please try again.");
      }
    } finally {
      setBusy(false);
    }
  }

  const inputCls = (k: keyof FormState) =>
    `w-full rounded-[10px] border bg-panel px-3.5 py-2.5 text-[16px] text-ink sm:text-[15px] outline-none transition-colors placeholder:text-ink-faint ${
      errors[k] ? "border-bad" : "border-line focus:border-accent"
    }`;
  const labelCls = "mb-1.5 block text-[12.5px] font-semibold text-ink-soft";
  const FieldError = ({ k }: { k: keyof FormState }) =>
    errors[k] ? <p className="mt-1.5 text-[12.5px] font-semibold text-bad">{errors[k]}</p> : null;

  if (donePage) {
    return (
      <div className="mx-auto w-full max-w-[560px] px-4 pb-16">
        <section className="mt-8 rounded-2xl border border-line bg-panel px-6 py-7">
          <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-faint">
            {donePage.fbConnected ? "Onboarding complete" : "Step 2 of onboarding — verify your Page"}
          </div>
          <h1 className="mt-1 text-[24px] font-extrabold tracking-tight text-navy-deep">{donePage.name}</h1>
          {donePage.fbConnected ? (
            <>
              <p className="mt-3 rounded-[10px] border border-line px-4 py-3 text-[14.5px] font-semibold leading-relaxed text-ink">
                ✓ Verified through Facebook. Facebook itself confirmed this Page belongs to you.
              </p>
              <p className="mt-3 text-[14px] leading-relaxed text-ink-soft">
                Your application is now with the admin for approval. You can already open your dashboard,
                teach your agent your products, and test it while you wait.
              </p>
              <button onClick={() => router.replace("/owner")} className="mt-5 w-full rounded-[10px] bg-accent px-5 py-2.5 text-[15px] font-bold text-accent-ink transition-opacity hover:opacity-90">
                Open my dashboard
              </button>
            </>
          ) : (
            <>
              <p className="mt-2 text-[14px] leading-relaxed text-ink-soft">
                Your workspace is created — now prove this Page is yours, right here in onboarding.
                Tap the button and approve on Facebook&apos;s own page. Only a Page admin can finish it,
                so completing it <strong className="text-ink">is</strong> the verification — there is no
                other way, and nobody can verify a Page they do not own.
              </p>
              <button onClick={() => onVerify(donePage.id)} disabled={fbBusy} className="mt-5 w-full rounded-[10px] bg-accent px-5 py-3 text-[15px] font-bold text-accent-ink transition-opacity hover:opacity-90 disabled:opacity-50">
                {fbBusy ? "Opening Facebook…" : "Verify with Facebook"}
              </button>
              <p className="mt-2 text-center text-[12.5px] text-ink-faint">
                You approve on Facebook&apos;s own page — we never see your password.
              </p>
              <button onClick={() => router.replace("/owner")} className="mt-3 w-full text-[13px] font-semibold text-ink-soft underline decoration-line underline-offset-4 hover:text-ink">
                I&apos;ll verify later in Page setup
              </button>
            </>
          )}
        </section>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-[560px] px-4 pb-16">
      <section className="mt-8 rounded-2xl border border-line bg-panel px-6 py-7">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/gomostha-logo.svg" alt="Gomostha" className="mb-4 h-11 w-11 rounded-[11px]" />
        <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-faint">Get your Page Agent</div>
        <h1 className="mt-1 text-[24px] font-extrabold tracking-tight text-navy-deep">Start your Page Agent</h1>
        <p className="mt-1.5 text-[13.5px] leading-relaxed text-ink-soft">
          One account, one Facebook Page. Right after this form, you prove the Page is yours
          through Facebook&apos;s own connect — inside this onboarding, not later. We never ask
          for your Facebook password.
        </p>
        <form onSubmit={submit} className="mt-6 space-y-4" noValidate>
          <div>
            <label htmlFor="name" className={labelCls}>Your name</label>
            <input id="name" value={form.name} onChange={set("name")} className={inputCls("name")} placeholder="e.g. Istiak Hussain" aria-invalid={Boolean(errors.name)} />
            <FieldError k="name" />
          </div>
          <div>
            <label htmlFor="email" className={labelCls}>Email</label>
            <input id="email" type="email" value={form.email} onChange={set("email")} className={inputCls("email")} placeholder="you@example.com" aria-invalid={Boolean(errors.email)} />
            <FieldError k="email" />
          </div>
          <div>
            <label htmlFor="phone" className={labelCls}>Phone / WhatsApp number</label>
            <input id="phone" type="tel" value={form.phone} onChange={set("phone")} className={inputCls("phone")} placeholder="e.g. 01XXXXXXXXX" aria-invalid={Boolean(errors.phone)} />
            <FieldError k="phone" />
          </div>
          <div>
            <label htmlFor="password" className={labelCls}>Create a password</label>
            <input id="password" type="password" value={form.password} onChange={set("password")} className={inputCls("password")} placeholder="At least 6 characters" aria-invalid={Boolean(errors.password)} />
            <FieldError k="password" />
          </div>
          <div className="border-t border-line pt-4">
            <label htmlFor="pageName" className={labelCls}>Facebook Page name</label>
            <input id="pageName" value={form.pageName} onChange={set("pageName")} className={inputCls("pageName")} placeholder="e.g. Style Mart BD" aria-invalid={Boolean(errors.pageName)} />
            <FieldError k="pageName" />
          </div>
          <div>
            <label htmlFor="pageUrl" className={labelCls}>Facebook Page link</label>
            <input id="pageUrl" value={form.pageUrl} onChange={set("pageUrl")} className={inputCls("pageUrl")} placeholder="facebook.com/yourpage" aria-invalid={Boolean(errors.pageUrl)} />
            <FieldError k="pageUrl" />
          </div>
          <div>
            <label htmlFor="category" className={labelCls}>What does your Page sell?</label>
            <select id="category" value={form.category} onChange={set("category")} className={inputCls("category")}>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            <FieldError k="category" />
          </div>
          {error && <p className="rounded-[10px] bg-mist px-3.5 py-2.5 text-[13.5px] font-semibold text-bad">{error}</p>}
          <button type="submit" disabled={busy} className="w-full rounded-[10px] bg-accent px-5 py-2.5 text-[15px] font-bold text-accent-ink transition-opacity hover:opacity-90 disabled:opacity-50">
            {busy ? "Creating your workspace…" : "Create my workspace"}
          </button>
        </form>
        <p className="mt-5 border-t border-line pt-4 text-[13.5px] text-ink-soft">
          Already have an account?{" "}
          <Link href="/owner/login" className="font-bold text-accent">Owner login</Link>
        </p>
      </section>
    </div>
  );
}
