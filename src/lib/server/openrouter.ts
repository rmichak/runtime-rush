import "server-only";

/**
 * A small client for OpenRouter's chat completions endpoint, which fronts
 * models from many providers behind one key. Only what the tutor needs:
 * one streamed reply, text only.
 */

const ENDPOINT = "https://openrouter.ai/api/v1/chat/completions";

export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

/** A failed call, with OpenRouter's HTTP status (402 means the key's credit limit is used up). */
export class OpenRouterError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "OpenRouterError";
  }
}

interface StreamOptions {
  /** One model id, or several: the first is tried first and the rest are fallbacks in order. */
  models: string[];
  messages: ChatMessage[];
  maxTokens: number;
  signal: AbortSignal;
}

function errorText(body: string, fallback: string): string {
  try {
    const parsed = JSON.parse(body) as { error?: { message?: string } };
    return parsed.error?.message || fallback;
  } catch {
    return body.slice(0, 300) || fallback;
  }
}

/**
 * Streams one reply, handing each piece of text to `onText` as it arrives.
 * Stops early when `signal` is aborted. Resolves with the finish reason
 * ("stop", "length", "content_filter" and so on), or null if none was sent.
 */
export async function streamChat(options: StreamOptions, onText: (text: string) => void): Promise<string | null> {
  const [model, ...fallbacks] = options.models;
  const response = await fetch(ENDPOINT, {
    method: "POST",
    signal: options.signal,
    headers: {
      Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      ...(fallbacks.length ? { models: options.models } : { model }),
      messages: options.messages,
      max_tokens: options.maxTokens,
      stream: true,
      // Players' questions and code go only to providers that neither keep nor train on them.
      provider: { data_collection: "deny" },
    }),
  });
  if (!response.ok || !response.body) {
    const body = await response.text().catch(() => "");
    throw new OpenRouterError(response.status, errorText(body, response.statusText || "request failed"));
  }

  // Server-sent events: "data: {json}" lines, ": comment" keep-alives, and "data: [DONE]" at the end.
  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = "";
  let finish: string | null = null;
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) return finish;
      buffer += value;
      let newline: number;
      while ((newline = buffer.indexOf("\n")) >= 0) {
        const line = buffer.slice(0, newline).trim();
        buffer = buffer.slice(newline + 1);
        if (!line.startsWith("data:")) continue;
        const data = line.slice(5).trim();
        if (data === "[DONE]") return finish;
        let chunk: {
          error?: { code?: number | string; message?: string };
          choices?: { delta?: { content?: string | null }; finish_reason?: string | null }[];
        };
        try {
          chunk = JSON.parse(data);
        } catch {
          continue;
        }
        if (chunk.error) throw new OpenRouterError(Number(chunk.error.code) || 502, chunk.error.message || "the model stopped with an error");
        const choice = chunk.choices?.[0];
        const text = choice?.delta?.content;
        if (text) {
          onText(text);
          if (options.signal.aborted) return finish;
        }
        if (choice?.finish_reason) finish = choice.finish_reason;
      }
    }
  } finally {
    await reader.cancel().catch(() => undefined);
  }
}
