"use client";

import { useEffect, useRef } from "react";

/* Interactive hero shade: the hero section carries a soft shaded
   gradient (the .hero-shade class in globals.css). This component
   makes the main glow gently follow the visitor's pointer across
   the hero — a quiet "the agent is alive" touch that matches the
   service. It only sets two CSS variables on the parent section;
   the gradient itself is pure CSS, so the shade is fully present
   with no JS, on touch devices, and for reduced-motion visitors
   (who get the static shade, no following). */
export default function HeroGlow() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = ref.current?.parentElement;
    if (!host) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!window.matchMedia("(pointer: fine)").matches) return;

    let raf = 0;
    const onMove = (e: PointerEvent) => {
      const r = host.getBoundingClientRect();
      const x = ((e.clientX - r.left) / r.width) * 100;
      const y = ((e.clientY - r.top) / r.height) * 100;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        host.style.setProperty("--gx", `${x.toFixed(1)}%`);
        host.style.setProperty("--gy", `${y.toFixed(1)}%`);
      });
    };
    host.addEventListener("pointermove", onMove);
    return () => {
      host.removeEventListener("pointermove", onMove);
      cancelAnimationFrame(raf);
    };
  }, []);

  return <div ref={ref} aria-hidden className="pointer-events-none absolute inset-0" />;
}
