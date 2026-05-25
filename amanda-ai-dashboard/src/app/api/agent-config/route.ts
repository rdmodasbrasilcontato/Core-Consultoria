import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";

const BACKEND_URL = process.env.AMANDA_BACKEND_URL ?? "http://localhost:3000";
const ADMIN_KEY   = process.env.AMANDA_ADMIN_KEY   ?? "";

export async function GET() {
  try {
    const { data, error } = await supabaseAdmin
      .from("system_settings")
      .select("key, value")
      .in("key", ["agent_name", "agent_description", "agent_personality",
                  "agent_prompt", "agent_provider", "agent_model",
                  "agent_temperature", "agent_max_tokens", "agent_key_masked",
                  "agent_api_key"]);

    if (error) throw error;

    const cfg: Record<string, string> = {};
    (data ?? []).forEach(r => { cfg[r.key] = r.value; });

    // só exibe a máscara se a chave real ainda existir no banco
    const hasKey = !!(cfg["agent_api_key"] ?? "").trim();

    return NextResponse.json({
      name:        cfg["agent_name"]        ?? "Amanda",
      description: cfg["agent_description"] ?? "",
      personality: cfg["agent_personality"] ?? "",
      prompt:      cfg["agent_prompt"]      ?? "",
      provider:    cfg["agent_provider"]    ?? "openai",
      model:       cfg["agent_model"]       ?? "gpt-4o",
      temperature: cfg["agent_temperature"] ?? "0.7",
      maxTokens:   cfg["agent_max_tokens"]  ?? "25",
      keyMasked:   hasKey ? (cfg["agent_key_masked"] ?? "") : "",
    });
  } catch (err) {
    console.error("agent-config GET error:", err);
    return NextResponse.json({ error: "Erro ao carregar configuração" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { name, description, personality, prompt, provider,
            model, temperature, maxTokens, apiKey } = body;

    const rows: { key: string; value: string; atualizado_em: string }[] = [];
    const now = new Date().toISOString();

    const upsert = (key: string, value: string) =>
      rows.push({ key, value, atualizado_em: now });

    if (name        !== undefined) upsert("agent_name",        name);
    if (description !== undefined) upsert("agent_description", description);
    if (personality !== undefined) upsert("agent_personality", personality);
    if (prompt      !== undefined) upsert("agent_prompt",      prompt);
    if (provider    !== undefined) upsert("agent_provider",    provider);
    if (model       !== undefined) upsert("agent_model",       model);
    if (temperature !== undefined) upsert("agent_temperature", String(temperature));
    if (maxTokens   !== undefined) upsert("agent_max_tokens",  String(maxTokens));

    if (body.clearKey) {
      upsert("agent_api_key",    "");
      upsert("agent_key_masked", "");
    } else if (apiKey) {
      const masked = apiKey.slice(0, 8) + "••••••••••••" + apiKey.slice(-4);
      upsert("agent_key_masked", masked);
      upsert("agent_api_key", apiKey);
    }

    if (rows.length > 0) {
      const { error } = await supabaseAdmin
        .from("system_settings")
        .upsert(rows, { onConflict: "key" });
      if (error) throw error;
    }

    // Notifica o backend para recarregar sem restart
    try {
      await fetch(`${BACKEND_URL}/admin/agent-config/reload`, {
        method: "POST",
        headers: { "x-admin-key": ADMIN_KEY },
      });
    } catch { /* non-fatal */ }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("agent-config POST error:", err);
    return NextResponse.json({ error: "Erro ao salvar configuração" }, { status: 500 });
  }
}
