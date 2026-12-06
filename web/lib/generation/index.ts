import type { GenerationEvent, GenerationRequest } from "./types";
import { mockGenerate } from "./mock";

export * from "./types";

/**
 * Single entry point the UI calls. Set NEXT_PUBLIC_GENERATOR=api once
 * `POST /api/generate` exists and streams `GenerationEvent`s as SSE (`data: {json}\n\n`).
 */
export function generateGuide(req: GenerationRequest, signal?: AbortSignal): AsyncGenerator<GenerationEvent> {
  if (process.env.NEXT_PUBLIC_GENERATOR === "api") return streamFromApi(req, signal);
  return mockGenerate(req, signal);
}

async function* streamFromApi(req: GenerationRequest, signal?: AbortSignal): AsyncGenerator<GenerationEvent> {
  const res = await fetch("/api/generate", {
    method: "POST",
    headers: { "content-type": "application/json", accept: "text/event-stream" },
    body: JSON.stringify(req),
    signal,
  });
  if (!res.ok || !res.body) {
    yield { type: "error", message: `Generator returned ${res.status}` };
    return;
  }
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buf = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buf += decoder.decode(value, { stream: true });
    let i: number;
    while ((i = buf.indexOf("\n\n")) >= 0) {
      const chunk = buf.slice(0, i);
      buf = buf.slice(i + 2);
      const data = chunk
        .split("\n")
        .filter((l) => l.startsWith("data:"))
        .map((l) => l.slice(5).trim())
        .join("");
      if (data) yield JSON.parse(data) as GenerationEvent;
    }
  }
}

/** Generated guides live in sessionStorage until there's a backend to persist them. */
export const DRAFT_KEY = (slug: string) => `ofg-draft:${slug}`;
