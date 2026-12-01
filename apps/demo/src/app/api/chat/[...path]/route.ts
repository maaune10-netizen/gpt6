import type { NextRequest } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Server-side proxy for an OpenAI-compatible provider.
 * The API key never reaches the browser: configure
 * AI_EXPERIENCE_LLM_BASE_URL and AI_EXPERIENCE_LLM_API_KEY on the server.
 */
export async function POST(
  request: NextRequest,
  context: { params: Promise<{ path?: string[] }> },
) {
  const baseUrl = process.env.AI_EXPERIENCE_LLM_BASE_URL;
  const apiKey = process.env.AI_EXPERIENCE_LLM_API_KEY;
  if (!baseUrl) {
    return Response.json(
      { error: { type: "not_configured", message: "AI_EXPERIENCE_LLM_BASE_URL is not set" } },
      { status: 503 },
    );
  }
  const { path } = await context.params;
  const target = `${baseUrl.replace(/\/$/, "")}/${(path ?? ["chat", "completions"]).join("/")}`;
  const body = await request.text();

  const upstream = await fetch(target, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      ...(apiKey ? { authorization: `Bearer ${apiKey}` } : {}),
      "x-opencode-session":
        request.headers.get("x-opencode-session") ?? `ai-experience-${Date.now()}`,
      "user-agent": "ai-experience/0.1",
    },
    body,
    signal: request.signal,
  });

  return new Response(upstream.body, {
    status: upstream.status,
    headers: {
      "content-type": upstream.headers.get("content-type") ?? "text/event-stream",
      "cache-control": "no-cache, no-transform",
      connection: "keep-alive",
    },
  });
}
