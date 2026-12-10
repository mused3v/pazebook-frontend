"use client";

/** Reset password — the page the emailed link lands on.
 *  Reads ?token= from the link; the token works once, for 30 minutes. */
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { resetPassword } from "@/api-service/api-service";
import { ApiError } from "@/api-service/interceptor";

export default function ResetPasswordMain() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") || "";
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (password !== confirm) {
      setError("The two passwords do not match.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await resetPassword(token, password);
      setDone(true);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong. Please request a new link.");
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
      <h1 className="mt-1.5 text-[28px] font-black tracking-[-0.02em] text-navy-deep">Choose a new password</h1>
      {done ? (
        <div className="mt-5">
          <p className="rounded-[10px] border border-line bg-panel px-4 py-3.5 text-[14.5px] leading-relaxed text-ink">
            Your password is changed. Sign in with the new one.
          </p>
          <p className="mt-4 text-[13.5px]">
            <Link href="/owner/login" className="font-bold text-accent">Sign in</Link>
          </p>
        </div>
      ) : !token ? (
        <p className="mt-5 rounded-[10px] bg-mist px-4 py-3.5 text-[14.5px] font-semibold text-bad">
          This page needs the full link from your email. <Link href="/forgot-password" className="underline">Request a new link</Link>
        </p>
      ) : (
        <form onSubmit={onSubmit} className="mt-6 grid gap-4">
          <div>
            <label className="mb-1.5 block text-[13px] font-semibold text-ink" htmlFor="reset-password">New password</label>
            <input id="reset-password" type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} className={inputCls} autoComplete="new-password" />
          </div>
          <div>
            <label className="mb-1.5 block text-[13px] font-semibold text-ink" htmlFor="reset-confirm">Type it again</label>
            <input id="reset-confirm" type="password" required minLength={6} value={confirm} onChange={(e) => setConfirm(e.target.value)} className={inputCls} autoComplete="new-password" />
          </div>
          {error && <p className="rounded-[10px] bg-mist px-3.5 py-2.5 text-[13.5px] font-semibold text-bad">{error}</p>}
          <button disabled={busy} className="rounded-[10px] bg-accent px-5 py-3 text-[15px] font-bold text-accent-ink hover:opacity-90 disabled:opacity-50">
            {busy ? "Saving…" : "Save the new password"}
          </button>
        </form>
      )}
    </div>
  );
}
