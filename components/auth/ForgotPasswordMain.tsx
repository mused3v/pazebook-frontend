"use client";

/** Forgot password — ask for a reset link by email.
 *  Success wording stays generic on purpose: the page never reveals
 *  whether an email is registered. */
import Link from "next/link";
import { useState } from "react";
import { forgotPassword } from "@/api-service/api-service";
import { ApiError } from "@/api-service/interceptor";

export default function ForgotPasswordMain() {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await forgotPassword(email.trim());
      setSent(true);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  const inputCls = "w-full rounded-[10px] border border-line bg-panel px-3.5 py-2.5 text-[15px] text-ink placeholder:text-ink-faint focus:border-accent focus:outline-none";

  return (
    <div className="mx-auto max-w-[440px] px-4 py-16">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/gomostha-logo.svg" alt="Gomostha" className="mb-4 h-11 w-11 rounded-[11px]" />
      <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-faint">Password recovery</p>
      <h1 className="mt-1.5 text-[28px] font-black tracking-[-0.02em] text-navy-deep">Forgot your password?</h1>
      {sent ? (
        <div className="mt-5">
          <p className="rounded-[10px] border border-line bg-panel px-4 py-3.5 text-[14.5px] leading-relaxed text-ink">
            If that email has a Gomostha account, a reset link is on its way. The link works once and expires in 30 minutes — check your spam folder too.
          </p>
          <p className="mt-4 text-[13.5px] text-ink-soft">
            <Link href="/owner/login" className="font-bold text-accent">Back to sign in</Link>
          </p>
        </div>
      ) : (
        <>
          <p className="mt-1.5 text-[14.5px] leading-relaxed text-ink-soft">
            Type the email of your account and we will send you a link to choose a new password.
          </p>
          <form onSubmit={onSubmit} className="mt-6 grid gap-4">
            <div>
              <label className="mb-1.5 block text-[13px] font-semibold text-ink" htmlFor="forgot-email">Email</label>
              <input id="forgot-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className={inputCls} autoComplete="email" placeholder="you@example.com" />
            </div>
            {error && <p className="rounded-[10px] bg-mist px-3.5 py-2.5 text-[13.5px] font-semibold text-bad">{error}</p>}
            <button disabled={busy} className="rounded-[10px] bg-accent px-5 py-3 text-[15px] font-bold text-accent-ink hover:opacity-90 disabled:opacity-50">
              {busy ? "Sending…" : "Email me the reset link"}
            </button>
          </form>
          <p className="mt-4 text-[13.5px] text-ink-soft">
            Remembered it? <Link href="/owner/login" className="font-bold text-accent">Sign in</Link>
          </p>
        </>
      )}
    </div>
  );
}
