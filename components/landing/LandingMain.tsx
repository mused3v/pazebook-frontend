import Link from "next/link";
import RotatingWord from "./RotatingWord";
import DemoChat from "./DemoChat";
import HeroGlow from "./HeroGlow";
import HeroAgent from "./HeroAgent";

/* Landing — Gomostha (rebrand 2026-12-01, owner's brief). Gomostha
   (গোমস্তা) is the Bengali word for the owner's trusted manager —
   the person who ran the shop, served customers and kept the books
   while the owner watched over everything. That is exactly this
   product: an AI agent that works the Page like a gomostha, taught
   and monitored by its owner. Design: Relume band system + Khalid
   Farhan agency voice in the MuseTrade system (one accent,
   hairlines, micro-label + hero value). Copy is mostly English with
   some Bangla/Banglish — the first market is Bangladeshi Pages.
   No invented numbers anywhere. */

function Wrap({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`mx-auto w-full max-w-[1240px] px-4 sm:px-5 ${className}`}>{children}</div>;
}

function MicroLabel({ children }: { children: React.ReactNode }) {
  return <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-faint">{children}</div>;
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <h2 className="mt-1.5 text-[24px] font-extrabold tracking-tight text-navy-deep sm:text-[28px]">{children}</h2>;
}

const JOBS = [
  { name: "AI sales agent", line: "Answers Messenger chats, shows your products and takes tap-first COD orders — name, phone, address, confirmed.", tag: "Core" },
  { name: "AI receptionist", line: "Greets every customer the way you teach it, answers from your catalogue and your rules only, and hands over to you the moment a human is needed.", tag: "Core" },
  { name: "COD confirmation", line: "Every order is confirmed with the customer before it counts, so fake and accidental orders stop reaching your parcel pile.", tag: "Core" },
  { name: "Delivery manager", line: "Prepares courier bookings with your own courier account, keeps the order pipeline moving, and keeps customers informed.", tag: "Core" },
  { name: "Marketing assistant", line: "Drafts posts, captions and offers from your real catalogue. Nothing is ever posted without your tap.", tag: "Approval-first" },
  { name: "Daily reports", line: "One calm summary at the time you choose: orders, sales, and the questions it could not answer — nothing else.", tag: "Core" },
];

const DEMO_POINTS = [
  { title: "Tap, don't type", body: "Customers tap products and options — the only typing is name, phone and address at the end. Fewer mistakes, more finished orders." },
  { title: "Real totals, confirmed first", body: "Price × quantity + your delivery charge, shown and confirmed before the order counts. No invented numbers, ever." },
  { title: "Trained on your shop only", body: "This demo runs a sample shop. Your agent answers only from your catalogue, your prices and your rules — and hands hard questions to you." },
  { title: "You approve the big things", body: "Posts, refunds and ad spend always wait for your tap. The agent prepares; you decide." },
];

const START_STEPS = [
  { n: "1", title: "Connect your Page", body: "The official Facebook connect — you log in on Facebook and tap Allow. We never ask for your password." },
  { n: "2", title: "Teach your agent", body: "Small lessons: products, delivery charges, offers, and the answers you give every day. Paste your price list and the agent drafts your products for you." },
  { n: "3", title: "Choose its jobs", body: "Switch each job on per Page — sales, reception, delivery, marketing, reports." },
  { n: "4", title: "Test as a customer", body: "Talk to your own agent in a safe sandbox before a single real customer does." },
  { n: "5", title: "Go live", body: "Turn it on and watch from your dashboard. Pause it any time, with one tap." },
];

const CONTROL = [
  { title: "Pause anytime", body: "One tap stops the agent instantly. It resumes when you say so — you are never locked into it working." },
  { title: "Approvals, not surprises", body: "Posting, refunds and ad spend are prepared by the agent and sent only after your approval." },
  { title: "Your facts, only", body: "The agent answers from your catalogue and the rules you taught it. When it does not know, it hands the chat to you instead of guessing." },
  { title: "Official connection", body: "Your Page connects through Facebook's own login. No password is ever asked for, stored, or seen by us." },
];

const CHANNELS = [
  { title: "Messenger", body: "Your Page's inbox and comments — the agent sells, answers and takes confirmed COD orders there today.", tag: "Live" },
  { title: "Your web shop", body: "Every Page gets a public shop link. Guests order cash-on-delivery, and each order arrives in your pipeline waiting for confirmation.", tag: "Live" },
  { title: "Instagram", body: "DMs and comment-to-DM orders, connected through your linked Facebook Page — same agent, same catalogue.", tag: "On the roadmap" },
  { title: "WhatsApp", body: "Full catalogue orders inside the chat, with the same confirmation and courier flow as Messenger.", tag: "On the roadmap" },
  { title: "YouTube", body: "Comment replies: the agent drafts a real answer to every \u201cprice?\u201d comment — you approve with one tap, and buyers land on your Page or shop to order.", tag: "On the roadmap" },
];

const FAQS = [
  { q: "What does \u201cGomostha\u201d mean?", a: "গোমস্তা — in Bengal, the gomostha was the owner's trusted manager: the person who ran the shop, served the customers and kept the books while the owner kept watch over everything. Your Gomostha does the same work for your Facebook Page — an agent that works like your own manager, and answers to you." },
  { q: "Do you need my Facebook password?", a: "Never. Your Page connects through Facebook's official login — you sign in on Facebook itself and tap Allow. We receive a Page permission, not your password, and you can remove it from Facebook at any time." },
  { q: "What happens when the agent doesn't know an answer?", a: "It says so and hands the conversation to you, with the question flagged in your dashboard. It never invents a price, a policy or a promise." },
  { q: "Can I stop it whenever I want?", a: "Yes. Pause is one tap on your dashboard and takes effect instantly. Approvals for posts, refunds and ad spend stay yours even while it runs." },
  { q: "How long does setup take?", a: "One sitting for most Pages: connect, teach the basics, choose the jobs, test as a customer, go live. Products can be added by pasting your price list — the agent drafts them for your review." },
  { q: "Is Gomostha only for Bangladesh?", a: "It is built first for Bangladeshi Pages and businesses — Bangla, Banglish, bKash and cash-on-delivery are home ground here. Any Facebook Page, anywhere, can use it the same way." },
];

export default function LandingMain() {
  return (
    <div className="pb-16">
      {/* ── Hero ─────────────────────────────────────────── */}
      <section className="hero-shade relative overflow-hidden border-b border-line">
        <HeroGlow />
        <Wrap className="relative pb-10 pt-12 sm:pt-16">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-2 lg:gap-12">
            <div className="min-w-0">
              <MicroLabel>Gomostha · গোমস্তা — your Page&apos;s own manager</MicroLabel>
              <h1 className="mt-3 text-[38px] font-extrabold leading-[1.06] tracking-tight text-navy-deep sm:text-[54px] lg:text-[58px]">
                Your agent, your partner in <RotatingWord />
              </h1>
              <p className="mt-4 max-w-[560px] text-[15.5px] leading-relaxed text-ink-soft sm:text-[16.5px]">
                Gomostha is the AI manager for your Facebook Page — it answers customers, sells,
                confirms orders and keeps the books, trained only on your shop and connected the
                official way. You watch everything from one dashboard, and approve anything that matters.
              </p>
              <p className="mt-2 max-w-[560px] text-[14.5px] leading-relaxed text-ink-soft">
                আপনার পেজের নিজের গোমস্তা — কাস্টমার সামলায়, অর্ডার নেয়, হিসাব রাখে। মালিক আপনি, নজরদারিও আপনার।
              </p>
              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link href="/apply" className="rounded-[10px] bg-accent px-6 py-3 text-[15px] font-bold text-accent-ink transition-opacity hover:opacity-90">
                  Start your Page Agent
                </Link>
                <Link href="#demo-request" className="rounded-[10px] border border-line bg-panel px-6 py-3 text-[15px] font-bold text-ink transition-colors hover:bg-mist">
                  Request a demo
                </Link>
              </div>
              <p className="mt-4 text-[13.5px] font-semibold text-ink-soft">
                14-day free trial — see it work for your Page before you pay anything.
              </p>
            </div>
            <div className="min-w-0 pb-5 pt-2 lg:pb-8">
              <HeroAgent />
            </div>
          </div>

          {/* Proof strip — what the demonstration below actually does */}
          <div className="mt-10 grid gap-x-6 gap-y-5 border-t border-line pt-6 sm:grid-cols-3">
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-faint">First reply</div>
              <div className="mt-1 text-[19px] font-extrabold text-navy-deep">Instant — day or night</div>
              <div className="mt-0.5 text-[13px] text-ink-soft">Even at 2am, even on your closed days (as a polite notice).</div>
            </div>
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-faint">Every order</div>
              <div className="mt-1 text-[19px] font-extrabold text-navy-deep">Confirmed before it counts</div>
              <div className="mt-0.5 text-[13px] text-ink-soft">Real totals, customer says yes, then it enters your pipeline.</div>
            </div>
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-faint">Your control</div>
              <div className="mt-1 text-[19px] font-extrabold text-navy-deep">Pause in one tap</div>
              <div className="mt-0.5 text-[13px] text-ink-soft">Posts, refunds and ad spend always wait for your approval.</div>
            </div>
          </div>
        </Wrap>
      </section>

      {/* ── The agent's jobs ─────────────────────────────── */}
      <section id="services">
        <Wrap className="py-12 sm:py-14">
          <MicroLabel>One agent, every job</MicroLabel>
          <SectionTitle>What your Gomostha does</SectionTitle>
          <p className="mt-2 max-w-[560px] text-[14.5px] leading-relaxed text-ink-soft">
            Taught once on your shop, then switched on job by job — per Page.
          </p>
          <div className="mt-6 divide-y divide-line border-y border-line">
            {JOBS.map((j, i) => (
              <div key={j.name} className="flex items-baseline gap-4 py-4 sm:gap-6">
                <span className="tnum flex-none text-[13px] font-bold text-ink-faint">{String(i + 1).padStart(2, "0")}</span>
                <div className="min-w-0 flex-1">
                  <span className="text-[16px] font-bold text-ink">{j.name}</span>
                  <span className="mt-0.5 block max-w-[640px] text-[13.5px] leading-relaxed text-ink-soft">{j.line}</span>
                </div>
                <span className="flex-none rounded-full border border-line px-2.5 py-1 text-[11.5px] font-semibold text-ink-soft">{j.tag}</span>
              </div>
            ))}
          </div>
        </Wrap>
      </section>

      {/* ── Demonstration ────────────────────────────────── */}
      <section id="demo" className="border-y border-line bg-panel">
        <Wrap className="py-12 sm:py-14">
          <MicroLabel>Demonstration · লাইভ ডেমো</MicroLabel>
          <SectionTitle>Try the agent yourself</SectionTitle>
          <p className="mt-2 max-w-[640px] text-[14.5px] leading-relaxed text-ink-soft">
            This is a sample shop with its Gomostha switched on. Tap like a customer — pick a
            product, choose an option, confirm a cash-on-delivery order. Your own agent learns
            your catalogue, your tone and your delivery charges the same way.
          </p>
          <div className="mt-7 grid grid-cols-1 items-start gap-6 lg:grid-cols-5">
            <div className="min-w-0 lg:col-span-3">
              <DemoChat />
            </div>
            <div className="min-w-0 lg:col-span-2">
              <ol className="divide-y divide-line border-y border-line">
                {DEMO_POINTS.map((s, i) => (
                  <li key={s.title} className="flex gap-4 py-4">
                    <span className="flex h-6 w-6 flex-none items-center justify-center rounded-full bg-mist text-[12px] font-extrabold text-navy-deep">{i + 1}</span>
                    <div>
                      <div className="text-[14.5px] font-bold text-ink">{s.title}</div>
                      <p className="mt-0.5 text-[13.5px] leading-relaxed text-ink-soft">{s.body}</p>
                    </div>
                  </li>
                ))}
              </ol>
              <Link href="/apply" className="mt-5 inline-block rounded-[10px] bg-accent px-5 py-2.5 text-[14.5px] font-bold text-accent-ink transition-opacity hover:opacity-90">
                Start your Page Agent
              </Link>
              <p className="mt-3 text-[12.5px] leading-relaxed text-ink-faint">
                A scripted demonstration of the real order flow, on sample products. A live agent
                runs the same steps on your own Page.
              </p>
            </div>
          </div>
        </Wrap>
      </section>

      {/* ── Request a demo ───────────────────────────────── */}
      <section id="demo-request">
        <Wrap className="py-12 sm:py-14">
          <MicroLabel>Request a demo</MicroLabel>
          <SectionTitle>See it working on your own Page</SectionTitle>
          <p className="mt-2 max-w-[620px] text-[14.5px] leading-relaxed text-ink-soft">
            The sample shop shows the flow — your own Page shows the truth. Request a demo and
            we onboard you personally during early access: connect your Page, teach the agent a
            few of your real products, and watch it answer like your own gomostha before you
            decide anything.
          </p>
          <div className="mt-6 grid gap-x-6 gap-y-5 border-t border-line pt-6 sm:grid-cols-3">
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-faint">Step one</div>
              <div className="mt-1 text-[15px] font-bold text-ink">Tell us about your Page</div>
              <div className="mt-0.5 text-[13px] leading-relaxed text-ink-soft">Two minutes on the start form — your Page name, what you sell, how to reach you.</div>
            </div>
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-faint">Step two</div>
              <div className="mt-1 text-[15px] font-bold text-ink">We set it up with you</div>
              <div className="mt-0.5 text-[13px] leading-relaxed text-ink-soft">Your Page connects the official way, and your agent learns your real products and prices.</div>
            </div>
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-faint">Step three</div>
              <div className="mt-1 text-[15px] font-bold text-ink">You test it as a customer</div>
              <div className="mt-0.5 text-[13px] leading-relaxed text-ink-soft">Message your own Page and watch it sell. Go live only when you are satisfied.</div>
            </div>
          </div>
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Link href="/apply" className="rounded-[10px] bg-accent px-6 py-3 text-[15px] font-bold text-accent-ink transition-opacity hover:opacity-90">
              Request your demo
            </Link>
            <Link href="#demo" className="rounded-[10px] border border-line px-6 py-3 text-[15px] font-bold text-ink transition-colors hover:bg-mist">
              Try the live demonstration first
            </Link>
          </div>
        </Wrap>
      </section>

      {/* ── How onboarding works ─────────────────────────── */}
      <section id="how" className="border-y border-line bg-panel">
        <Wrap className="py-12 sm:py-14">
          <MicroLabel>How onboarding works</MicroLabel>
          <SectionTitle>Live in five steps</SectionTitle>
          <div className="mt-7 grid gap-x-6 gap-y-6 sm:grid-cols-2 lg:grid-cols-5">
            {START_STEPS.map((s, i) => (
              <div key={s.n} className="border-t-2 border-line pt-4">
                <div className="tnum text-[13px] font-bold text-accent">Step {s.n}</div>
                <div className="mt-1.5 text-[15px] font-bold text-ink">{s.title}</div>
                <p className="mt-1 text-[13px] leading-relaxed text-ink-soft">{s.body}</p>
                {i < START_STEPS.length - 1 && <span className="sr-only">then</span>}
              </div>
            ))}
          </div>
          <Link href="/apply" className="mt-8 inline-block rounded-[10px] border border-line px-5 py-2.5 text-[14.5px] font-bold text-ink transition-colors hover:bg-mist">
            Start step 1 — connect your Page
          </Link>
        </Wrap>
      </section>

      {/* ── You stay in charge ───────────────────────────── */}
      <section>
        <Wrap className="py-12 sm:py-14">
          <MicroLabel>Control</MicroLabel>
          <SectionTitle>You stay in charge</SectionTitle>
          <div className="mt-6 grid gap-x-10 lg:grid-cols-2">
            <div className="divide-y divide-line border-y border-line">
              {CONTROL.slice(0, 2).map((c) => (
                <div key={c.title} className="py-4">
                  <div className="text-[15px] font-bold text-ink">{c.title}</div>
                  <p className="mt-0.5 max-w-[480px] text-[13.5px] leading-relaxed text-ink-soft">{c.body}</p>
                </div>
              ))}
            </div>
            <div className="divide-y divide-line border-y border-line max-lg:border-t-0">
              {CONTROL.slice(2).map((c) => (
                <div key={c.title} className="py-4">
                  <div className="text-[15px] font-bold text-ink">{c.title}</div>
                  <p className="mt-0.5 max-w-[480px] text-[13.5px] leading-relaxed text-ink-soft">{c.body}</p>
                </div>
              ))}
            </div>
          </div>
        </Wrap>
      </section>

      {/* ── Channels ─────────────────────────────────────── */}
      <section id="channels" className="border-y border-line bg-panel">
        <Wrap className="py-12 sm:py-14">
          <MicroLabel>Channels</MicroLabel>
          <SectionTitle>One agent, everywhere your customers already are</SectionTitle>
          <div className="mt-6 divide-y divide-line border-y border-line">
            {CHANNELS.map((c) => (
              <div key={c.title} className="flex items-baseline justify-between gap-4 py-4">
                <div>
                  <div className="text-[15px] font-bold text-ink">{c.title}</div>
                  <div className="mt-0.5 max-w-[640px] text-[13.5px] leading-relaxed text-ink-soft">{c.body}</div>
                </div>
                <span className={`flex-none rounded-full border px-2.5 py-1 text-[11.5px] font-semibold ${c.tag === "Live" ? "border-accent text-accent" : "border-line text-ink-soft"}`}>{c.tag}</span>
              </div>
            ))}
          </div>
        </Wrap>
      </section>

      {/* ── Launch offer ─────────────────────────────────── */}
      <section id="offer" className="border-y border-line bg-panel">
        <Wrap className="py-12 sm:py-14">
          <MicroLabel>Launch offer</MicroLabel>
          <SectionTitle>Start with everything on the table</SectionTitle>
          <div className="mt-7 divide-y divide-line border-y border-line">
            <div className="flex flex-wrap items-baseline gap-x-6 gap-y-1 py-5">
              <span className="tnum w-10 flex-none text-[15px] font-extrabold text-accent">01</span>
              <h3 className="min-w-[220px] flex-1 text-[17px] font-extrabold text-navy-deep">14-day free trial</h3>
              <p className="w-full text-[14.5px] leading-relaxed text-ink-soft sm:w-auto sm:max-w-[520px] sm:flex-1">
                Your full agent, free for 14 days — answering, selling and reporting on your real Page before you pay anything.
              </p>
            </div>
            <div className="flex flex-wrap items-baseline gap-x-6 gap-y-1 py-5">
              <span className="tnum w-10 flex-none text-[15px] font-extrabold text-accent">02</span>
              <h3 className="min-w-[220px] flex-1 text-[17px] font-extrabold text-navy-deep">A complete social manager</h3>
              <p className="w-full text-[14.5px] leading-relaxed text-ink-soft sm:w-auto sm:max-w-[520px] sm:flex-1">
                Sales, support, orders, delivery and marketing for your Page — one agent, one dashboard, nothing scattered.
              </p>
            </div>
            <div className="flex flex-wrap items-baseline gap-x-6 gap-y-1 py-5">
              <span className="tnum w-10 flex-none text-[15px] font-extrabold text-accent">03</span>
              <h3 className="min-w-[220px] flex-1 text-[17px] font-extrabold text-navy-deep">Free website design — first 10 businesses</h3>
              <p className="w-full text-[14.5px] leading-relaxed text-ink-soft sm:w-auto sm:max-w-[520px] sm:flex-1">
                Join among the first 10 businesses and we customize your shop website design for free — your colours, your style, your shop.
              </p>
            </div>
          </div>
        </Wrap>
      </section>

      {/* ── Pricing teaser ───────────────────────────────── */}
      <section>
        <Wrap className="py-12 sm:py-14">
          <MicroLabel>Pricing</MicroLabel>
          <SectionTitle>Start free. Plans priced openly.</SectionTitle>
          <p className="mt-2 max-w-[600px] text-[14.5px] leading-relaxed text-ink-soft">
            Every business starts with a 14-day free trial, and Gomostha is free while in
            early access. Paid plan prices will be published here before they ever apply
            to you — never a surprise charge.
          </p>
          <Link href="/pricing" className="mt-5 inline-block rounded-[10px] border border-line px-5 py-2.5 text-[14.5px] font-bold text-ink transition-colors hover:bg-mist">
            See pricing
          </Link>
        </Wrap>
      </section>

      {/* ── FAQ ──────────────────────────────────────────── */}
      <section className="border-y border-line bg-panel">
        <Wrap className="py-12 sm:py-14">
          <MicroLabel>Questions</MicroLabel>
          <SectionTitle>Asked by Page owners</SectionTitle>
          <div className="mt-6 divide-y divide-line border-y border-line">
            {FAQS.map((f) => (
              <details key={f.q} className="group py-4">
                <summary className="cursor-pointer list-none text-[15px] font-bold text-ink marker:hidden [&::-webkit-details-marker]:hidden">
                  {f.q}
                  <span className="float-right text-ink-faint transition-transform group-open:rotate-45" aria-hidden>+</span>
                </summary>
                <p className="mt-2 max-w-[680px] text-[13.5px] leading-relaxed text-ink-soft">{f.a}</p>
              </details>
            ))}
          </div>
        </Wrap>
      </section>

      {/* ── Closing ──────────────────────────────────────── */}
      <section className="border-t border-line">
        <Wrap className="py-14 text-center sm:py-16">
          <h2 className="mx-auto max-w-[560px] text-[26px] font-extrabold tracking-tight text-navy-deep sm:text-[32px]">
            Let&apos;s put your Page to work.
          </h2>
          <p className="mx-auto mt-3 max-w-[480px] text-[14.5px] leading-relaxed text-ink-soft">
            Your Page is already getting messages. Give it a gomostha that answers every one of
            them — taught by you, watched by you.
          </p>
          <Link href="/apply" className="mt-6 inline-block rounded-[10px] bg-accent px-6 py-3 text-[15px] font-bold text-accent-ink transition-opacity hover:opacity-90">
            Start your Page Agent
          </Link>
          <p className="mt-3 text-[12.5px] text-ink-faint">Free while in early access · No Facebook password, ever · ফ্রি দিয়ে শুরু করুন</p>
        </Wrap>
      </section>

      <footer className="mt-10">
        <Wrap className="flex flex-wrap items-center justify-between gap-3 text-[13px] text-ink-faint">
          <span>© 2026 Gomostha</span>
          <span className="flex gap-4">
            <Link href="/pricing" className="hover:text-ink">Pricing</Link>
            <Link href="/privacy" className="hover:text-ink">Privacy</Link>
            <Link href="/terms" className="hover:text-ink">Terms</Link>
            <Link href="/apply" className="hover:text-ink">Start your Page Agent</Link>
          </span>
        </Wrap>
      </footer>
    </div>
  );
}
