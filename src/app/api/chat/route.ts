import Anthropic from "@anthropic-ai/sdk";
import { getLevel } from "@/content/levels";
import { AuthError, rateLimit, requireUser } from "@/lib/server/auth";
import { getAttempt } from "@/lib/server/game";
import { HINT_ORDER, isWarmup } from "@/lib/scoring";
import { body } from "@/lib/server/respond";
import { StoreNotConfigured } from "@/lib/server/store";
import {
  GLOBAL_DAILY_LIMIT,
  PLAYER_DAILY_LIMIT,
  SPOILER_NOTE,
  TUTOR_MODEL,
  shapeConversation,
  spoilerCutoff,
  tutorSystemPrompt,
} from "@/lib/server/tutor";

export const maxDuration = 60;

const DAY = 60 * 60 * 24;

const plain = (message: string, status: number) =>
  new Response(message, { status, headers: { "Content-Type": "text/plain; charset=utf-8" } });

/** Streams the tutor's reply as plain text. */
export async function POST(request: Request) {
  if (!process.env.ANTHROPIC_API_KEY && !process.env.ANTHROPIC_AUTH_TOKEN) {
    return plain("The Operator is off shift: this copy of the game has no API key configured.", 503);
  }

  let system: string;
  let messages: Anthropic.Beta.BetaMessageParam[];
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

  const client = new Anthropic();
  const upstream = client.beta.messages.stream({
    model: TUTOR_MODEL,
    // Replies are a few sentences. The ceiling leaves room for the model's thinking.
    max_tokens: 2000,
    output_config: { effort: "low" },
    // If the model declines for a policy reason, the API retries on its default
    // fallback model inside the same call instead of leaving the player with nothing.
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    system,
    messages,
  });

  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let full = "";
      let sent = 0;
      let cut = false;
      try {
        for await (const event of upstream) {
          if (event.type !== "content_block_delta" || event.delta.type !== "text_delta") continue;
          full += event.delta.text;
          const cutoff = spoilerCutoff(full, fn);
          if (cutoff !== null) {
            if (cutoff > sent) controller.enqueue(encoder.encode(full.slice(sent, cutoff)));
            controller.enqueue(encoder.encode(SPOILER_NOTE));
            cut = true;
            upstream.abort();
            break;
          }
          // Hold back a short tail so a "def name" split across two chunks is still caught.
          const safe = Math.max(sent, full.length - 40);
          if (safe > sent) {
            controller.enqueue(encoder.encode(full.slice(sent, safe)));
            sent = safe;
          }
        }
        if (!cut) {
          if (full.length > sent) controller.enqueue(encoder.encode(full.slice(sent)));
          const final = await upstream.finalMessage();
          if (final.stop_reason === "refusal" || !full.trim()) {
            controller.enqueue(encoder.encode("I cannot help with that one. Ask me about the problem, your code, or Python itself."));
          }
        }
      } catch (error) {
        if (!cut) {
          let message = "The line to the Operator dropped. Try again.";
          if (error instanceof Anthropic.RateLimitError) message = "The Operator is swamped right now. Try again in a moment.";
          else if (error instanceof Anthropic.AuthenticationError) message = "The Operator's key is not working. Tell whoever runs this machine.";
          else if (error instanceof Anthropic.APIError) console.error(`[runtime-rush] tutor API error ${error.status}`, error.message);
          else console.error("[runtime-rush] tutor stream failed", error);
          controller.enqueue(encoder.encode(full ? `\n\n(${message})` : message));
        }
      } finally {
        controller.close();
      }
    },
    cancel() {
      upstream.abort();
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
