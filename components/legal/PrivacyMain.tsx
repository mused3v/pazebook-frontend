const SECTIONS: { h: string; body: string[] }[] = [
  {
    h: "Who we are",
    body: [
      "Pazebook is an AI assistant service for Facebook Page owners. A Page owner connects their Page, teaches the assistant about their shop, and the assistant replies to customers, helps take orders, and reports back to the owner.",
      "Questions about this policy: mused3v@gmail.com.",
    ],
  },
  {
    h: "What we collect",
    body: [
      "Owner accounts: your name, email address, and phone number when you apply or sign up.",
      "Connected Pages: when you connect a Facebook Page, we receive the Page's name and ID, and an access token issued by Facebook. The token is stored on our server only — it is never shown on any public page.",
      "Customer conversations: messages customers send to a connected Page are processed so the assistant can reply and help with orders.",
      "Orders: when a customer orders through the assistant or a Page's shop page, we store the details they give — name, phone number, delivery address, and what they ordered — so the Page owner can fulfil the order.",
      "Teaching data: the products, prices, and answers a Page owner types into Pazebook are stored so the assistant can use them.",
    ],
  },
  {
    h: "How we use it",
    body: [
      "Everything above is used for one purpose: running the assistant for the Page it belongs to — replying to that Page's customers, taking that Page's orders, booking delivery when the owner asks, and showing the owner their own activity and reports.",
      "We do not sell personal data. We do not use customer messages for advertising, and we do not share one Page's data with another Page.",
    ],
  },
  {
    h: "Facebook data",
    body: [
      "We receive Page data through Facebook's official interfaces, only with the Page owner's permission, and only for Pages the owner chooses to connect.",
      "A Page owner can remove Pazebook from their Facebook settings at any time — that stops our access immediately. To have stored Page data deleted as well, email us at mused3v@gmail.com.",
    ],
  },
  {
    h: "Who else sees data",
    body: [
      "The hosting and email providers that keep Pazebook running process data on our behalf. When a Page owner books a delivery, the order details go to the courier company the owner chose. Nobody else receives personal data from us, except where the law requires it.",
    ],
  },
  {
    h: "Keeping and deleting data",
    body: [
      "We keep account and Page data while the account is active. A Page owner can email mused3v@gmail.com at any time to ask for their account and Page data to be deleted; we complete deletion within 30 days.",
    ],
  },
  {
    h: "Cookies and sign-in",
    body: [
      "We store a sign-in token in your browser so you stay logged in. We do not use advertising cookies.",
    ],
  },
  {
    h: "Children",
    body: ["Pazebook is a tool for business owners. It is not directed at children."],
  },
  {
    h: "Changes to this policy",
    body: ["If this policy changes, the new version will be posted on this page with a new date."],
  },
];

export default function PrivacyMain() {
  return (
    <div className="mx-auto w-full max-w-[1240px] px-4 pb-16 sm:px-5">
      <section className="mt-6 rounded-2xl border border-line bg-panel">
        <div className="px-5 pt-8 sm:px-8">
          <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-faint">Legal</div>
          <h1 className="mt-1 text-[30px] font-extrabold tracking-tight text-navy-deep sm:text-[34px]">Privacy Policy</h1>
          <p className="mt-2 max-w-[560px] text-[14.5px] leading-relaxed text-ink-soft">
            What Pazebook collects, why, and how to have it deleted — in plain words.
            Last updated 1 December 2026.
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
