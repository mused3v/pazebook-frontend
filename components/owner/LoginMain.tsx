"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { login } from "@/api-service/api-service";
import { ApiError, getSessionUser } from "@/api-service/interceptor";

export default function LoginMain() {
  const router = useRouter();
  const params = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const u = getSessionUser();
    if (u) router.replace(u.role === "admin" ? "/admin" : "/owner");
  }, [router]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const user = await login(email.trim(), password);
      toast.success(`Welcome back, ${user.name || user.email}`);
      const next = params.get("next");
      router.replace(user.role === "admin" ? "/admin" : next && next.startsWith("/") ? next : "/owner");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Login failed. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  const inputCls =
    "w-full rounded-[10px] border border-line bg-panel px-3.5 py-2.5 text-[16px] text-ink sm:text-[15px] outline-none transition-colors placeholder:text-ink-faint focus:border-accent";

  return (
    <div className="mx-auto w-full max-w-[440px] px-4 pb-16">
      <section className="mt-8 rounded-2xl border border-line bg-panel px-6 py-7">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/gomostha-logo.svg" alt="Gomostha" className="mb-4 h-11 w-11 rounded-[11px]" />
        <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-faint">Owner login</div>
        <h1 className="mt-1 text-[24px] font-extrabold tracking-tight text-navy-deep">Welcome back</h1>
        <p className="mt-1.5 text-[13.5px] text-ink-soft">Sign in to watch your Page Agent and approve what matters.</p>
        <form onSubmit={submit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="email" className="mb-1.5 block text-[12.5px] font-semibold text-ink-soft">Email</label>
            <input id="email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputCls} placeholder="you@example.com" />
          </div>
          <div>
            <label htmlFor="password" className="mb-1.5 block text-[12.5px] font-semibold text-ink-soft">Password</label>
            <div className="relative">
              <input id="password" type={show ? "text" : "password"} required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className={`${inputCls} pr-11`} placeholder="Your password" />
              <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? "Hide password" : "Show password"} className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full px-2 py-1 text-[12px] font-bold text-ink-soft hover:text-ink">
                {show ? "Hide" : "Show"}
              </button>
            </div>
          </div>
          {error && <p className="rounded-[10px] bg-mist px-3.5 py-2.5 text-[13.5px] font-semibold text-bad">{error}</p>}
          <button type="submit" disabled={busy} className="w-full rounded-[10px] bg-accent px-5 py-2.5 text-[15px] font-bold text-accent-ink transition-opacity hover:opacity-90 disabled:opacity-50">
            {busy ? "Signing in…" : "Sign in"}
          </button>
          <p className="text-right">
            <Link href="/forgot-password" className="text-[13px] font-semibold text-ink-soft underline decoration-line underline-offset-4 hover:text-ink">Forgot your password?</Link>
          </p>
        </form>
        <p className="mt-5 border-t border-line pt-4 text-[13.5px] text-ink-soft">
          New to Gomostha?{" "}
          <Link href="/apply" className="font-bold text-accent">Start your Page Agent</Link>
        </p>
      </section>
    </div>
  );
}
