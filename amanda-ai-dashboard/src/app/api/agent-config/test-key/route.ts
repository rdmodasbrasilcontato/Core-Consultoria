import { NextRequest, NextResponse } from "next/server";

function detectProvider(key: string): string {
  if (key.startsWith("sk-ant-")) return "claude";
  if (key.startsWith("sk-"))     return "openai";
  if (key.startsWith("AIza"))    return "gemini";
  if (key.startsWith("xai-"))    return "grok";
  return "unknown";
}

export async function POST(req: NextRequest) {
  try {
    const { apiKey } = await req.json() as { apiKey: string };
    if (!apiKey?.trim()) {
      return NextResponse.json({ ok: false, error: "Chave não informada" }, { status: 400 });
    }

    const provider = detectProvider(apiKey.trim());

    if (provider === "openai") {
      const res = await fetch("https://api.openai.com/v1/models", {
        headers: { Authorization: `Bearer ${apiKey.trim()}` },
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        return NextResponse.json({ ok: false, provider, error: err?.error?.message ?? "Chave inválida" });
      }
      return NextResponse.json({ ok: true, provider, label: "GPT (OpenAI)" });
    }

    if (provider === "claude") {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "x-api-key": apiKey.trim(),
          "anthropic-version": "2023-06-01",
          "content-type": "application/json",
        },
        body: JSON.stringify({
          model: "claude-haiku-4-5-20251001",
          max_tokens: 10,
          messages: [{ role: "user", content: "hi" }],
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        return NextResponse.json({ ok: false, provider, error: err?.error?.message ?? "Chave inválida" });
      }
      return NextResponse.json({ ok: true, provider, label: "Claude (Anthropic)" });
    }

    if (provider === "gemini") {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1/models?key=${apiKey.trim()}`
      );
      if (!res.ok) {
        return NextResponse.json({ ok: false, provider, error: "Chave Gemini inválida" });
      }
      return NextResponse.json({ ok: true, provider, label: "Gemini (Google)" });
    }

    return NextResponse.json({
      ok: false,
      provider: "unknown",
      error: "Formato de chave não reconhecido. Formatos suportados: sk-... (OpenAI), sk-ant-... (Anthropic), AIza... (Gemini), xai-... (Grok)",
    });
  } catch (err) {
    console.error("test-key error:", err);
    return NextResponse.json({ ok: false, error: "Erro ao testar chave" }, { status: 500 });
  }
}
