"use client";

import Image from "next/image";
import { PointerEvent, useEffect, useRef, useState } from "react";

/* Owner direction 2026-12-08: the new shop-owner picture belongs on
   app.gomostha.com, the social-agent sister asset, with the same
   interactive agentic motionography he liked on the agency draft.
   The main agency landing stays motionography-only. This is a sample
   flow, not a live customer conversation. */

const STAGES = [
  { label: "Question received", speaker: "Customer", message: "Do you have this in green?" },
  { label: "Agent understands", speaker: "Gomostha agent", message: "Checking the product, price and stock…" },
  { label: "Next step shaped", speaker: "Gomostha agent", message: "Yes, it is available. Share your delivery area to order." },
  { label: "Human handoff", speaker: "Shop owner", message: "I’ll step in whenever judgement is needed." },
] as const;

export default function HeroAgent() {
  const [stage, setStage] = useState(0);
  const [paused, setPaused] = useState(false);
  const [userPaused, setUserPaused] = useState(false);
  const figureRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (paused || userPaused || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => setStage((current) => (current + 1) % STAGES.length), 3600);
    return () => window.clearInterval(timer);
  }, [paused, userPaused]);

  function handlePointerMove(event: PointerEvent<HTMLElement>) {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const rect = event.currentTarget.getBoundingClientRect();
    event.currentTarget.style.setProperty("--agent-hero-x", ((event.clientX - rect.left) / rect.width - 0.5).toFixed(3));
    event.currentTarget.style.setProperty("--agent-hero-y", ((event.clientY - rect.top) / rect.height - 0.5).toFixed(3));
  }

  function resetPointer() {
    figureRef.current?.style.setProperty("--agent-hero-x", "0");
    figureRef.current?.style.setProperty("--agent-hero-y", "0");
    setPaused(false);
  }

  const current = STAGES[stage];

  return (
    <figure
      ref={figureRef}
      className="agent-photo-motion"
      data-stage={stage}
      onPointerMove={handlePointerMove}
      onPointerEnter={() => setPaused(true)}
      onPointerLeave={resetPointer}
      onFocus={() => setPaused(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setPaused(false);
      }}
    >
      <Image
        className="agent-photo-motion-photo"
        src="/images/gomostha-agent-hero.jpg"
        alt="A Bangladeshi small-business owner checking customer orders beside packed parcels"
        fill
        priority
        sizes="(max-width: 1024px) 100vw, 46vw"
      />
      <div className="agent-photo-motion-shade" aria-hidden="true" />
      <svg className="agent-photo-motion-route" viewBox="0 0 720 520" preserveAspectRatio="none" aria-hidden="true">
        <path className="agent-photo-motion-line" d="M92 386 C190 300 250 356 338 272 S520 150 628 196" />
        <circle className="agent-photo-motion-node" cx="92" cy="386" r="7" />
        <circle className="agent-photo-motion-node" cx="338" cy="272" r="7" />
        <circle className="agent-photo-motion-node" cx="628" cy="196" r="7" />
      </svg>
      <div className="agent-photo-motion-card">
        <div className="agent-photo-motion-topline">
          <span className="agent-photo-motion-mark" aria-hidden="true">g/</span>
          <span>Gomostha agent</span>
          <span className="agent-photo-motion-live"><i aria-hidden="true" />Agent flow</span>
        </div>
        <p className="agent-photo-motion-stage">{current.label}</p>
        <div className="agent-photo-motion-message" key={current.label}>
          <span>{current.speaker}</span>
          <p>{current.message}</p>
        </div>
        <div className="agent-photo-motion-progress" aria-hidden="true">
          {STAGES.map((item, index) => <i key={item.label} className={index <= stage ? "is-done" : undefined} />)}
        </div>
      </div>
      <figcaption className="agent-photo-motion-caption">
        <span>Your Page, handled with care</span>
        <span className="agent-photo-motion-controls">
          <span aria-hidden="true">{String(stage + 1).padStart(2, "0")} / 04</span>
          <button type="button" className="agent-photo-motion-pause" onClick={() => { setUserPaused((value) => !value); setPaused(false); }}>
            {userPaused ? "Play" : "Pause"}
          </button>
          <span className="agent-photo-motion-dots">
            {STAGES.map((item, index) => (
              <button key={item.label} type="button" className={index === stage ? "is-active" : undefined} aria-label={`Show ${item.label}`} aria-pressed={index === stage} onClick={() => setStage(index)} />
            ))}
          </span>
        </span>
      </figcaption>
    </figure>
  );
}
