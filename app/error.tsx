"use client";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main style={{ padding: "3rem 1.5rem", textAlign: "center", fontFamily: "system-ui" }}>
      <h1 style={{ fontSize: "1.4rem", marginBottom: ".5rem" }}>Something went wrong</h1>
      <p style={{ opacity: .75, marginBottom: "1.25rem" }}>Please try again. If it keeps happening, tell the shop owner.</p>
      <button onClick={reset} style={{ padding: ".6rem 1.2rem", borderRadius: ".6rem", border: "1px solid currentColor", background: "transparent", cursor: "pointer" }}>Try again</button>
    </main>
  );
}
