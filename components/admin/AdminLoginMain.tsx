"use client";

/** The platform admin's own door — /admin/login.
 *  Page owners never come here; an owner account is refused politely. */
import { useRouter } from "next/navigation";
import { useState } from "react";
import toast from "react-hot-toast";
import { login } from "@/api-service/api-service";
import { ApiError, clearSession } from "@/api-service/interceptor";

export default function AdminLoginMain() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const user = await login(email.trim(), password);
      if (user.role !== "admin") {
        clearSession();
        toast.error("That account is a Page owner account. This door is only for the platform admin.");
        return;
      }
      router.replace("/admin");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Could not sign in. Check the email and password.");
    } finally {
      setBusy(false);
    }
  }

  const inputCls = "w-full rounded-[10px] border border-line bg-panel px-3.5 py-2.5 text-[15px] text-ink placeholder:text-ink-faint focus:border-accent focus:outline-none";

  return (
    <div className="mx-auto max-w-[440px] px-4 py-16">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/gomostha-logo.svg" alt="Gomostha" className="mb-4 h-11 w-11 rounded-[11px]" />
      <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-faint">Gomostha admin</p>
      <h1 className="mt-1.5 text-[28px] font-black tracking-[-0.02em] text-navy-deep">Admin sign in</h1>
      <p className="mt-1.5 text-[14.5px] leading-relaxed text-ink-soft">
        The whole platform: every owner, every Page, every setup. Only the platform admin account opens this door.
      </p>
      <form onSubmit={onSubmit} className="mt-6 grid gap-4">
        <div>
          <label className="mb-1.5 block text-[13px] font-semibold text-ink" htmlFor="admin-email">Admin email</label>
          <input id="admin-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className={inputCls} autoComplete="email" placeholder="you@gomostha.com" />
        </div>
        <div>
          <label className="mb-1.5 block text-[13px] font-semibold text-ink" htmlFor="admin-password">Password</label>
          <input id="admin-password" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} className={inputCls} autoComplete="current-password" />
        </div>
        <button disabled={busy} className="rounded-[10px] bg-accent px-5 py-3 text-[15px] font-bold text-accent-ink hover:opacity-90 disabled:opacity-50">
          {busy ? "Signing in…" : "Sign in to admin"}
        </button>
        <p className="text-right">
          <a href="/forgot-password" className="text-[13px] font-semibold text-ink-soft underline decoration-line underline-offset-4 hover:text-ink">Forgot your password?</a>
        </p>
      </form>
    </div>
  );
}
