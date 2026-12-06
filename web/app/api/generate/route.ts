import { revalidatePath } from "next/cache";
import { runAgent, hasGeminiKey } from "@/lib/agent/run";
import { getGuide } from "@/lib/guides";
import { getStore, safeSlug } from "@/lib/store";
import type { GenerationEvent, GenerationRequest } from "@/lib/generation/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
/** Vercel: a full run takes 1–3 minutes. */
export const maxDuration = 300;

// Small in-memory rate limit so a public deploy can't burn the Gemini key.
const WINDOW_MS = 60 * 60 * 1000;
const PER_WINDOW = Number(process.env.GENERATE_PER_HOUR ?? 6);
const hits = new Map<string, number[]>();

export async function POST(request: Request) {
  if (!hasGeminiKey()) return Response.json({ error: "GEMINI_API_KEY is not set on the server." }, { status: 503 });

  let body: GenerationRequest;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const query = typeof body.query === "string" ? body.query.trim().slice(0, 120) : "";
  const website = typeof body.website === "string" ? body.website.trim().slice(0, 200) : undefined;
  if (query.length < 2) return Response.json({ error: "Enter an app name or website." }, { status: 400 });

  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= PER_WINDOW) {
    return Response.json({ error: `Limit of ${PER_WINDOW} guides per hour reached. Try again later.` }, { status: 429 });
  }
  hits.set(ip, [...recent, now]);

  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (ev: GenerationEvent) => controller.enqueue(encoder.encode(`data: ${JSON.stringify(ev)}\n\n`));
      // Keep proxies from closing an idle connection during the long write step.
      const ping = setInterval(() => controller.enqueue(encoder.encode(": ping\n\n")), 15_000);
      try {
        for await (const ev of runAgent({ query, website }, request.signal)) {
          if (ev.type !== "done") {
            send(ev);
            continue;
          }
          // Save before announcing "done", so the redirect lands on a page that exists.
          const guide = { ...ev.guide, slug: safeSlug(ev.guide.slug) };
          // Hand-written library guides own their slug; agent versions get a suffix.
          if (getGuide(guide.slug)) guide.slug = `${guide.slug}-agent`;
          try {
            const saved = await getStore().save(guide);
            revalidatePath("/");
            revalidatePath(`/guides/${guide.slug}`);
            send({ type: "log", message: `Saved (${getStore().kind === "postgres" ? "database" : "local file"}, run ${saved.runs})`, level: "found" });
            send({ type: "done", guide, url: `/guides/${guide.slug}` });
          } catch (e) {
            console.error("[generate] save failed", e);
            send({ type: "log", message: "Couldn't save the guide. It stays in this browser tab only.", level: "warn" });
            send({ type: "done", guide });
          }
        }
      } catch (e) {
        if (!request.signal.aborted) {
          console.error("[generate]", e);
          send({ type: "error", message: e instanceof Error ? e.message.slice(0, 200) : "Agent failed" });
        }
      } finally {
        clearInterval(ping);
        try {
          controller.close();
        } catch {
          /* already closed by client abort */
        }
      }
    },
  });

  return new Response(stream, {
    headers: {
      "content-type": "text/event-stream; charset=utf-8",
      "cache-control": "no-cache, no-transform",
      connection: "keep-alive",
      "x-accel-buffering": "no",
    },
  });
}
