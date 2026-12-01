import Link from "next/link";

const TIERS = [
  {
    name: "Starter",
    price: "Free",
    per: "in early access",
    who: "One Page, getting your first agent live",
    includes: "AI sales agent · receptionist · COD confirmation · daily report · 1 Facebook Page",
  },
  {
    name: "Growth",
    price: "Announced soon",
    per: "",
    who: "Pages with daily orders that need delivery tracking and marketing help",
    includes: "Everything in Starter · delivery tracking · marketing drafts · follow-up messages · priority support",
  },
  {
    name: "Business",
    price: "Announced soon",
    per: "",
    who: "Several Pages, one calm place to watch them all",
    includes: "Everything in Growth · multiple Pages · team roles · custom rules per Page",
  },
];

export default function PricingMain() {
  return (
    <div className="mx-auto w-full max-w-[1240px] px-4 pb-16 sm:px-5">
      <section className="mt-6 rounded-2xl border border-line bg-panel">
        <div className="px-5 pt-8 sm:px-8">
          <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-faint">Pricing</div>
          <h1 className="mt-1 text-[30px] font-extrabold tracking-tight text-navy-deep sm:text-[34px]">Plans</h1>
          <p className="mt-2 max-w-[520px] text-[14.5px] leading-relaxed text-ink-soft">
            Pazebook is in early access. The first Pages start free while we onboard them
            personally — paid plans open soon, and early Pages keep their welcome terms.
          </p>
        </div>
        <div className="mt-4 divide-y divide-line border-t border-line pb-2">
          {TIERS.map((t) => (
            <div key={t.name} className="flex flex-wrap items-start justify-between gap-4 px-5 py-5 sm:px-8">
              <div className="min-w-[220px]">
                <div className="text-[16px] font-extrabold text-ink">{t.name}</div>
                <div className="mt-0.5 max-w-[340px] text-[13.5px] text-ink-soft">{t.who}</div>
                <div className="mt-2 max-w-[520px] text-[13px] leading-relaxed text-ink-faint">{t.includes}</div>
              </div>
              <div className="w-full text-left sm:w-auto sm:text-right">
                <div className="tnum text-[22px] font-extrabold text-navy-deep">{t.price}</div>
                {t.per && <div className="text-[12.5px] text-ink-faint">{t.per}</div>}
                <Link href="/apply" className="mt-2 inline-block rounded-[10px] border border-line px-4 py-2 text-[13.5px] font-bold text-ink transition-colors hover:bg-mist">
                  Start with this
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>
      <p className="mt-4 px-1 text-[12.5px] text-ink-faint">
        No Facebook password is ever asked for. The agent prepares — you approve posts, refunds and ad spend.
      </p>
    </div>
  );
}
