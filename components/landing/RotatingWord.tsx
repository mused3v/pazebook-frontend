"use client";
import { useEffect, useState } from "react";

/* The hero's rotating last word — cycles through the agent's real jobs.
   One quiet cross-fade; honours reduced-motion by not cycling at all. */
const WORDS = ["sales.", "support.", "orders.", "delivery.", "marketing.", "reports."];

export default function RotatingWord() {
  const [i, setI] = useState(0);
  const [show, setShow] = useState(true);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = setInterval(() => {
      setShow(false);
      setTimeout(() => {
        setI((v) => (v + 1) % WORDS.length);
        setShow(true);
      }, 220);
    }, 2600);
    return () => clearInterval(id);
  }, []);

  return (
    <span
      className={`inline-block text-accent transition-all duration-200 ${show ? "translate-y-0 opacity-100" : "translate-y-1 opacity-0"}`}
      aria-label={WORDS[i]}
    >
      {WORDS[i]}
    </span>
  );
}
