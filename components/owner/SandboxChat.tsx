"use client";
import { useEffect, useRef, useState } from "react";
import { sandboxChat, type PPage } from "@/api-service/api-service";

interface Msg {
  from: "agent" | "me";
  text: string;
  quickReplies?: { title: string; payload: string }[];
}

/**
 * Test chat — talks to the page's real agent engine through the sandbox
 * endpoint. Button taps send payloads, typed text sends text, exactly
 * like a customer in Messenger.
 */
export default function SandboxChat({ page }: { page: PPage }) {
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const startedFor = useRef<string>("");

  async function send(body: { text?: string; payload?: string }, echoText?: string) {
    if (busy) return;
    setBusy(true);
    if (echoText) setMsgs((m) => [...m, { from: "me", text: echoText }]);
    try {
      const replies = await sandboxChat(page.id, body);
      setMsgs((m) => [...m, ...replies.map((r) => ({ from: "agent" as const, text: r.text, quickReplies: r.quickReplies }))]);
    } catch {
      setMsgs((m) => [...m, { from: "agent", text: "(The test chat could not reach the agent. Try again.)" }]);
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    if (startedFor.current === page.id) return;
    startedFor.current = page.id;
    setMsgs([]);
    void send({ payload: "GET_STARTED" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page.id]);

  const starters = [
    "Price koto?",
    "Delivery charge koto?",
    ...(page.products[0] ? [`${page.products[0].Name} ache?`] : []),
    "Discount hobe?",
  ];

  return (
    <div className="flex h-full flex-col">
      <div className="min-h-0 flex-1 space-y-2.5 overflow-y-auto pr-1">
        {msgs.map((m, i) => (
          <div key={i} className={m.from === "me" ? "flex justify-end" : "flex justify-start"}>
            <div className="max-w-[85%]">
              <div
                className={`whitespace-pre-wrap rounded-2xl px-3.5 py-2.5 text-[13.5px] leading-relaxed ${
                  m.from === "me" ? "rounded-br-md bg-accent text-accent-ink" : "rounded-bl-md bg-mist text-ink"
                }`}
              >
                {m.text}
              </div>
              {m.quickReplies && m.quickReplies.length > 0 && (
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {m.quickReplies.map((q) => (
                    <button
                      key={q.payload + q.title}
                      disabled={busy}
                      onClick={() => void send({ payload: q.payload }, q.title)}
                      className="rounded-full border border-line bg-panel px-3 py-1 text-[12.5px] font-semibold text-ink transition-colors hover:border-accent disabled:opacity-50"
                    >
                      {q.title}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}
        {busy && <p className="text-[12.5px] text-ink-faint">Agent is typing…</p>}
      </div>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {starters.map((s) => (
          <button
            key={s}
            disabled={busy}
            onClick={() => void send({ text: s }, s)}
            className="rounded-full bg-mist px-3 py-1 text-[12.5px] font-semibold text-ink-soft transition-colors hover:text-ink disabled:opacity-50"
          >
            {s}
          </button>
        ))}
      </div>

      <form
        className="mt-2.5 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          const t = draft.trim();
          if (!t) return;
          setDraft("");
          void send({ text: t }, t);
        }}
      >
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Write as a customer…"
          className="min-w-0 flex-1 rounded-[10px] border border-line bg-panel px-3.5 py-2.5 text-[14px] text-ink outline-none placeholder:text-ink-faint focus:border-accent"
        />
        <button type="submit" disabled={busy || !draft.trim()} className="rounded-[10px] bg-accent px-4 py-2.5 text-[14px] font-bold text-accent-ink hover:opacity-90 disabled:opacity-50">
          Send
        </button>
      </form>
    </div>
  );
}
