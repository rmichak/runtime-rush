import { getLevel } from "@/content/levels";
import { AuthError, rateLimit, requireUser } from "@/lib/server/auth";
import { getAttempt } from "@/lib/server/game";
import { HINT_ORDER, isWarmup } from "@/lib/scoring";
import { OpenRouterError, streamChat } from "@/lib/server/openrouter";
import { body } from "@/lib/server/respond";
import { StoreNotConfigured } from "@/lib/server/store";
import {
  GLOBAL_DAILY_LIMIT,
  PLAYER_DAILY_LIMIT,
  SPOILER_NOTE,
  TUTOR_MODELS,
  shapeConversation,
  type ChatTurn,
  spoilerCutoff,
  tutorSystemPrompt,
} from "@/lib/server/tutor";

export const maxDuration = 60;

const DAY = 60 * 60 * 24;

const plain = (message: string, status: number) =>
  new Response(message, { status, headers: { "Content-Type": "text/plain; charset=utf-8" } });

/** What a player sees when the call to the model fails, by OpenRouter's status code. */
function failureText(error: unknown): string {
  if (error instanceof OpenRouterError) {
    if (error.status === 402) return "The Operator has used up this month's budget. Hints still work.";
    if (error.status === 429) return "The Operator is swamped right now. Try again in a moment.";
    if (error.status === 401) return "The Operator's key is not working. Tell whoever runs this machine.";
    if (error.status === 403) return "I cannot help with that one. Ask me about the problem, your code, or Python itself.";
    console.error(`[runtime-rush] tutor API error ${error.status}`, error.message);
  } else {
    console.error("[runtime-rush] tutor stream failed", error);
  }
  return "The line to the Operator dropped. Try again.";
}

/** Streams the tutor's reply as plain text. */
export async function POST(request: Request) {
  if (!process.env.OPENROUTER_API_KEY) {
    return plain("The Operator is off shift: this copy of the game has no API key configured.", 503);
  }

  let system: string;
  let messages: ChatTurn[];
  let fn: string;
  try {
    const user = await requireUser();
    const input = await body(request);
    const level = typeof input.levelId === "string" ? getLevel(input.levelId) : undefined;
    if (!level) return plain("No such level.", 404);

    const code = typeof input.code === "string" ? input.code.slice(0, 8000) : "";
    const lastRun = typeof input.lastRun === "string" ? input.lastRun.slice(0, 2500) : "";
    const shaped = shapeConversation(input.messages, code, lastRun);
    if (!shaped) return plain("Send a question for the Operator.", 400);

    await rateLimit(`chat:${user.id}`, 8, 60, "Easy on the buttons. Give the Operator a minute.");
    await rateLimit(`chatday:${user.id}`, PLAYER_DAILY_LIMIT, DAY, "The Operator has answered all your questions for today. Back tomorrow.");
    await rateLimit("chatday:all", GLOBAL_DAILY_LIMIT, DAY, "The Operator has gone home for the day. Hints still work.");

    // Which hints are paid for comes from the server's record, never from the browser.
    // In practice and on First Ball nothing is paid for, because every hint is free there.
    const attempt = await getAttempt(user.id);
    const free = input.practice === true || isWarmup(level);
    const bought = free ? HINT_ORDER : attempt?.levelId === level.id ? attempt.hints : [];
    system = tutorSystemPrompt(level, bought);
    messages = shaped;
    fn = level.fn;
  } catch (error) {
    if (error instanceof AuthError) return plain(error.message, error.status);
    if (error instanceof StoreNotConfigured) return plain("The machine's memory is unplugged right now.", 503);
    console.error("[runtime-rush] chat setup failed", error);
    return plain("The machine jammed. Try that again.", 500);
  }

  const abort = new AbortController();
  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let full = "";
      let sent = 0;
      let cut = false;
      try {
        const finish = await streamChat(
          {
            models: TUTOR_MODELS,
            messages: [{ role: "system", content: system }, ...messages],
            // Replies are a few sentences. The ceiling leaves room for models that think first.
            maxTokens: 2000,
            signal: abort.signal,
          },
          (text) => {
            if (cut) return;
            full += text;
            const cutoff = spoilerCutoff(full, fn);
            if (cutoff !== null) {
              if (cutoff > sent) controller.enqueue(encoder.encode(full.slice(sent, cutoff)));
              controller.enqueue(encoder.encode(SPOILER_NOTE));
              cut = true;
              abort.abort();
              return;
            }
            // Hold back a short tail so a "def name" split across two chunks is still caught.
            const safe = Math.max(sent, full.length - 40);
            if (safe > sent) {
              controller.enqueue(encoder.encode(full.slice(sent, safe)));
              sent = safe;
            }
          },
        );
        if (!cut) {
          if (full.length > sent) controller.enqueue(encoder.encode(full.slice(sent)));
          if (finish === "content_filter" || !full.trim()) {
            controller.enqueue(encoder.encode("I cannot help with that one. Ask me about the problem, your code, or Python itself."));
          }
        }
      } catch (error) {
        if (!cut) {
          const message = failureText(error);
          controller.enqueue(encoder.encode(full ? `\n\n(${message})` : message));
        }
      } finally {
        controller.close();
      }
    },
    cancel() {
      abort.abort();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Accel-Buffering": "no",
    },
  });
}
