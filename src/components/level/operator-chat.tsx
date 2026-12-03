"use client";

import { SendHorizontal } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { inline } from "./prose";

interface Turn {
  role: "user" | "assistant";
  content: string;
}

const OPENERS = ["Explain the problem a different way", "What does my error mean?", "Am I on the right track?"];

/** Splits a reply into paragraphs and small code blocks. */
function Reply({ text }: { text: string }) {
  const parts = text.split(/```(?:\w+)?\n?([\s\S]*?)(?:```|$)/g);
  return (
    <div className="space-y-2">
      {parts.map((part, i) =>
        i % 2 === 1 ? (
          <pre key={i} className="overflow-x-auto rounded-md bg-cabinet-950 px-3 py-2 font-mono text-[0.8125rem] text-cream-50">
            {part.trimEnd()}
          </pre>
        ) : (
          part
            .split(/\n{2,}/)
            .filter((p) => p.trim())
            .map((p, j) => <p key={`${i}-${j}`}>{inline(p.trim())}</p>)
        ),
      )}
    </div>
  );
}

interface OperatorChatProps {
  levelId: string;
  /** Read at send time, so the tutor always sees the latest code and test run. */
  getContext: () => { code: string; lastRun: string; practice?: boolean };
}

/** The tutor. It streams its answers and never writes the solution. */
export function OperatorChat({ levelId, getContext }: OperatorChatProps) {
  const [turns, setTurns] = useState<Turn[]>([]);
  const [draft, setDraft] = useState("");
  const [waiting, setWaiting] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "nearest" });
  }, [turns]);

  async function send(text: string) {
    const question = text.trim();
    if (!question || waiting) return;
    const history: Turn[] = [...turns, { role: "user", content: question }];
    setTurns([...history, { role: "assistant", content: "" }]);
    setDraft("");
    setWaiting(true);
    const setReply = (content: string) => setTurns([...history, { role: "assistant", content }]);
    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ levelId, messages: history, ...getContext() }),
      });
      if (!response.ok || !response.body) {
        setReply((await response.text().catch(() => "")) || "The line to the Operator dropped. Try again.");
        return;
      }
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let reply = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        reply += decoder.decode(value, { stream: true });
        setReply(reply);
      }
      if (!reply.trim()) setReply("The line to the Operator dropped. Try again.");
    } catch {
      setReply("Cannot reach the Operator. Check your connection and try again.");
    } finally {
      setWaiting(false);
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    void send(draft);
  }

  return (
    <div className="flex h-full min-h-[22rem] flex-col">
      <p className="text-ink-soft">
        Ask about the problem, your code, or Python itself. The Operator is free and can see your editor. It coaches, and
        it will not write the solution.
      </p>

      <div className="mt-4 flex-1 space-y-3 overflow-y-auto" aria-live="polite">
        {turns.length === 0 && (
          <ul className="flex flex-wrap gap-2">
            {OPENERS.map((opener) => (
              <li key={opener}>
                <button
                  type="button"
                  onClick={() => void send(opener)}
                  className="rounded-full border-2 border-ink bg-white px-3.5 py-1.5 text-[0.9375rem] font-semibold transition-colors hover:bg-sun-200"
                >
                  {opener}
                </button>
              </li>
            ))}
          </ul>
        )}
        {turns.map((turn, i) =>
          turn.role === "user" ? (
            <p key={i} className="ml-8 w-fit max-w-[85%] justify-self-end rounded-xl rounded-br-sm border-2 border-ink bg-cabinet-700 px-3.5 py-2 font-medium text-cream-50 [margin-inline-start:auto]">
              {turn.content}
            </p>
          ) : (
            <div key={i} className="mr-8 w-fit max-w-[92%] rounded-xl rounded-bl-sm border-2 border-ink bg-white px-3.5 py-2.5 font-medium">
              <p className="label mb-1 text-[0.75rem] text-flame-700">The Operator</p>
              {turn.content ? <Reply text={turn.content} /> : <p className="text-ink-soft [animation:blink_1s_steps(1,end)_infinite]">Thinking</p>}
            </div>
          ),
        )}
        <div ref={endRef} />
      </div>

      <form onSubmit={submit} className="mt-4 flex items-end gap-2">
        <label htmlFor="operator-question" className="sr-only">
          Ask the Operator
        </label>
        <textarea
          id="operator-question"
          className="field min-h-[2.9rem] flex-1 resize-none text-base font-medium"
          rows={1}
          maxLength={1500}
          value={draft}
          placeholder="Ask the Operator a question"
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              void send(draft);
            }
          }}
        />
        <button type="submit" className="btn btn-sun px-4" disabled={waiting || !draft.trim()} aria-label="Send">
          <SendHorizontal size={18} strokeWidth={2.75} aria-hidden />
        </button>
      </form>
    </div>
  );
}
