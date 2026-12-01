import Link from "next/link";

/* Small building pieces, MuseTrade standard: whisper label, hero value, hairline rows. */
function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="min-w-[130px] flex-1 px-4 py-3.5 first:pl-0 sm:px-5">
      <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-faint">{label}</div>
      <div className="tnum mt-1 text-[19px] font-extrabold leading-tight text-navy-deep">{value}</div>
      {sub && <div className="mt-0.5 text-[12.5px] text-ink-soft">{sub}</div>}
    </div>
  );
}

function Row({ title, blurb, tag }: { title: string; blurb: string; tag?: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4 px-5 py-4 sm:px-6">
      <div>
        <div className="text-[15px] font-bold text-ink">{title}</div>
        <div className="mt-0.5 max-w-[560px] text-[13.5px] leading-relaxed text-ink-soft">{blurb}</div>
      </div>
      {tag && <span className="flex-none rounded-full border border-line px-2.5 py-1 text-[11.5px] font-semibold text-ink-soft">{tag}</span>}
    </div>
  );
}

const SERVICES = [
  { title: "AI sales agent", blurb: "Answers customers in Messenger, shows your products, takes the order by taps — name, phone, address — and confirms cash on delivery.", tag: "Core" },
  { title: "AI receptionist", blurb: "Greets every customer the way you teach it, answers from your catalogue and your rules only, and hands over to you the moment a human is needed.", tag: "Core" },
  { title: "COD confirmation", blurb: "Every order is confirmed with the customer before it counts, so fake and accidental orders stop reaching your parcel pile.", tag: "Core" },
  { title: "Delivery tracking", blurb: "Orders move through a clear pipeline — confirmed, handed to courier, delivered — and customers get asked less, because they can see where things stand.", tag: "On the roadmap" },
  { title: "Marketing drafts", blurb: "The agent drafts your posts and campaigns from your own products. Nothing is ever posted without your tap.", tag: "Approval-first" },
  { title: "Daily report", blurb: "One calm summary at the time you choose: orders, sales, questions it could not answer — the things worth your attention, nothing else.", tag: "Core" },
];

const CHANNELS = [
  { title: "Messenger", blurb: "Your Page's inbox and comments — the agent sells, answers and takes confirmed COD orders there today.", tag: "Live" },
  { title: "Instagram", blurb: "DMs and comment-to-DM orders, connected through your linked Facebook Page — same agent, same catalogue.", tag: "On the roadmap" },
  { title: "WhatsApp", blurb: "Full catalogue orders inside the chat, with the same confirmation and courier flow as Messenger.", tag: "On the roadmap" },
  { title: "YouTube", blurb: "Comment replies: the agent drafts a real answer to every \u201cprice?\u201d comment on your videos — you approve with one tap, and buyers land on your Page or shop to order.", tag: "On the roadmap" },
  { title: "Your web shop", blurb: "Every Page gets a public shop link. Guests order cash-on-delivery, and each order arrives in your pipeline waiting for your confirmation.", tag: "Live" },
];

const STEPS = [
  { n: "1", title: "Connect your Page", blurb: "The official Facebook connect — you log in on Facebook and tap Allow. We never ask for your password." },
  { n: "2", title: "Teach it your shop", blurb: "Small lessons: your products, delivery charges, offers, and the answers you give every day — each with a live preview of what customers will see." },
  { n: "3", title: "Monitor and approve", blurb: "Your agent works, you watch from one dashboard. Posts, refunds and ad spend always wait for your approval. Pause it any time." },
];

export default function LandingMain() {
  return (
    <div className="mx-auto w-full max-w-[1240px] px-4 pb-16 sm:px-5">
      {/* Hero — one panel, hairline stat strip */}
      <section className="mt-6 rounded-2xl border border-line bg-panel">
        <div className="px-5 pb-2 pt-8 sm:px-8 sm:pt-10">
          <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-faint">
            AI Page Assistant · for Facebook Page owners
          </div>
          <h1 className="mt-2 max-w-[640px] text-[32px] font-extrabold leading-[1.12] tracking-tight text-navy-deep sm:text-[38px]">
            The assistant that runs your Facebook Page
          </h1>
          <p className="mt-3 max-w-[560px] text-[15px] leading-relaxed text-ink-soft">
            Pazebook sells, answers, confirms COD orders and follows delivery for your Page —
            while you monitor everything from one calm dashboard and approve anything that matters.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-3 pb-6">
            <Link href="/apply" className="rounded-[10px] bg-accent px-5 py-2.5 text-[15px] font-bold text-accent-ink transition-opacity hover:opacity-90">
              Start your Page Agent
            </Link>
            <Link href="/pricing" className="rounded-[10px] border border-line px-5 py-2.5 text-[15px] font-bold text-ink transition-colors hover:bg-mist">
              See pricing
            </Link>
          </div>
        </div>
        <div className="flex flex-wrap border-t border-line px-1 sm:px-3">
          <Stat label="Agent jobs" value="6" sub="Sales, support, COD, delivery, marketing, reports" />
          <Stat label="Answers from" value="Your shop only" sub="Your catalogue and rules — never invented" />
          <Stat label="You approve" value="Posts · refunds · ads" sub="The agent prepares, you decide" />
          <Stat label="Control" value="Pause anytime" sub="One tap stops the agent instantly" />
        </div>
      </section>

      {/* Services — one panel, hairline rows */}
      <section id="services" className="mt-6 rounded-2xl border border-line bg-panel">
        <div className="px-5 pt-6 sm:px-6">
          <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-faint">Services</div>
          <h2 className="mt-1 text-[21px] font-extrabold tracking-tight text-navy-deep">Everything your Page needs, in one agent</h2>
        </div>
        <div className="mt-2 divide-y divide-line pb-2">
          {SERVICES.map((s) => (
            <Row key={s.title} {...s} />
          ))}
        </div>
      </section>

      {/* Channels — one panel, hairline rows */}
      <section id="channels" className="mt-6 rounded-2xl border border-line bg-panel">
        <div className="px-5 pt-6 sm:px-6">
          <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-faint">Channels</div>
          <h2 className="mt-1 text-[21px] font-extrabold tracking-tight text-navy-deep">One agent, everywhere your customers already are</h2>
        </div>
        <div className="mt-2 divide-y divide-line pb-2">
          {CHANNELS.map((c) => (
            <Row key={c.title} {...c} />
          ))}
        </div>
      </section>

      {/* How it works — numbered hairline rows */}
      <section id="how" className="mt-6 rounded-2xl border border-line bg-panel">
        <div className="px-5 pt-6 sm:px-6">
          <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-faint">How it works</div>
          <h2 className="mt-1 text-[21px] font-extrabold tracking-tight text-navy-deep">Live in one sitting</h2>
        </div>
        <div className="mt-2 divide-y divide-line pb-2">
          {STEPS.map((s) => (
            <div key={s.n} className="flex gap-4 px-5 py-4 sm:px-6">
              <span className="flex h-7 w-7 flex-none items-center justify-center rounded-full bg-mist text-[13px] font-extrabold text-navy-deep">{s.n}</span>
              <div>
                <div className="text-[15px] font-bold text-ink">{s.title}</div>
                <div className="mt-0.5 max-w-[560px] text-[13.5px] leading-relaxed text-ink-soft">{s.blurb}</div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Closing CTA */}
      <section className="mt-6 rounded-2xl border border-line bg-panel px-5 py-8 text-center sm:px-8">
        <h2 className="text-[21px] font-extrabold tracking-tight text-navy-deep">Your Page is already getting messages.</h2>
        <p className="mx-auto mt-2 max-w-[480px] text-[14.5px] leading-relaxed text-ink-soft">
          Give it an agent that answers every one of them — taught by you, watched by you.
        </p>
        <Link href="/apply" className="mt-5 inline-block rounded-[10px] bg-accent px-5 py-2.5 text-[15px] font-bold text-accent-ink transition-opacity hover:opacity-90">
          Start your Page Agent
        </Link>
        <p className="mt-3 text-[12.5px] text-ink-faint">Free while in early access · No Facebook password, ever</p>
      </section>

      <footer className="mt-8 flex flex-wrap items-center justify-between gap-3 px-1 text-[13px] text-ink-faint">
        <span>© 2026 Pazebook</span>
        <span className="flex gap-4">
          <Link href="/pricing" className="hover:text-ink">Pricing</Link>
          <Link href="/apply" className="hover:text-ink">Start your Page Agent</Link>
        </span>
      </footer>
    </div>
  );
}
