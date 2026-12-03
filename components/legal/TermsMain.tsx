const SECTIONS: { h: string; body: string[] }[] = [
  {
    h: "What Gomostha is",
    body: [
      "Gomostha is an AI assistant for Facebook Page owners. It replies to a Page's customers, helps take orders, and reports to the owner, using the information the owner teaches it. Gomostha is in early access, and features may change as it grows.",
      "The Gomostha service is operated by Arif Store, a business registered in Chattogram, Bangladesh.",
    ],
  },
  {
    h: "Your account and your Pages",
    body: [
      "You are responsible for your account and for keeping your password safe. Only connect Facebook Pages that you own or administer — connecting a Page is your statement that you have the right to do so.",
    ],
  },
  {
    h: "The assistant acts for you",
    body: [
      "The assistant speaks to your customers in your shop's name, using your products, prices, and answers. You are responsible for those products, prices, and promises. A sale is an agreement between you and your customer — Gomostha is the tool, never the seller.",
      "For sensitive actions such as publishing posts or spending on ads, the assistant prepares the work and you approve it before anything goes out, where those features are enabled.",
    ],
  },
  {
    h: "Acceptable use",
    body: [
      "Do not use Gomostha to send spam, to sell illegal goods, or to break Facebook's rules or the law. We may suspend accounts that do.",
    ],
  },
  {
    h: "Early access and pricing",
    body: [
      "Gomostha is free while in early access. Paid plans will be announced before they apply to anyone, and nobody will ever be charged without agreeing first.",
    ],
  },
  {
    h: "Availability and responsibility",
    body: [
      "We work to keep Gomostha running, but during early access the service is provided as it is, without guarantees. To the fullest extent the law allows, our total responsibility for any claim is limited to the amount you paid us in the three months before the claim (which, during free early access, is zero).",
    ],
  },
  {
    h: "Ending the service",
    body: [
      "You can stop at any time: disconnect your Page and close your account. We may close accounts that break these terms. You can ask for your data to be deleted as described in the Privacy Policy.",
    ],
  },
  {
    h: "Changes and contact",
    body: [
      "If these terms change, the new version will be posted on this page with a new date. Continuing to use Gomostha after a change means you accept the new terms.",
      "Questions: mused3v@gmail.com.",
    ],
  },
];

export default function TermsMain() {
  return (
    <div className="mx-auto w-full max-w-[1240px] px-4 pb-16 sm:px-5">
      <section className="mt-6 rounded-2xl border border-line bg-panel">
        <div className="px-5 pt-8 sm:px-8">
          <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-faint">Legal</div>
          <h1 className="mt-1 text-[30px] font-extrabold tracking-tight text-navy-deep sm:text-[34px]">Terms of Service</h1>
          <p className="mt-2 max-w-[560px] text-[14.5px] leading-relaxed text-ink-soft">
            The simple agreement between Gomostha and the Page owners who use it.
            Last updated 3 December 2026.
          </p>
        </div>
        <div className="mt-4 divide-y divide-line border-t border-line pb-2">
          {SECTIONS.map((s) => (
            <div key={s.h} className="px-5 py-5 sm:px-8">
              <h2 className="text-[15px] font-bold text-navy-deep">{s.h}</h2>
              {s.body.map((p, i) => (
                <p key={i} className="mt-1.5 max-w-[720px] text-[14.5px] leading-relaxed text-ink-soft">{p}</p>
              ))}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
