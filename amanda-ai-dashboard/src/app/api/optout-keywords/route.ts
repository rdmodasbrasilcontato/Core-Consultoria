import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";

const BACKEND_URL = process.env.AMANDA_BACKEND_URL ?? "http://localhost:3000";
const ADMIN_KEY   = process.env.AMANDA_ADMIN_KEY   ?? "";

export async function GET() {
  try {
    const { data, error } = await supabaseAdmin
      .from("system_settings")
      .select("value")
      .eq("key", "optout_keywords")
      .single();

    if (error && error.code !== "PGRST116") throw error;

    const keywords: string[] = data?.value
      ? JSON.parse(data.value)
      : ["NÃO", "PARAR", "CANCELAR", "SAIR", "STOP"];

    return NextResponse.json({ keywords });
  } catch (err) {
    console.error("optout-keywords GET error:", err);
    return NextResponse.json({ keywords: [] });
  }
}

export async function POST(req: NextRequest) {
  try {
    const { keywords } = await req.json() as { keywords: string[] };
    if (!Array.isArray(keywords)) {
      return NextResponse.json({ error: "keywords deve ser um array" }, { status: 400 });
    }

    const cleaned = keywords
      .map((k: string) => k.trim().toUpperCase())
      .filter(Boolean);

    const { error } = await supabaseAdmin
      .from("system_settings")
      .upsert(
        { key: "optout_keywords", value: JSON.stringify(cleaned), atualizado_em: new Date().toISOString() },
        { onConflict: "key" }
      );

    if (error) throw error;

    // Notifica o backend para recarregar
    try {
      await fetch(`${BACKEND_URL}/admin/optout-keywords/reload`, {
        method: "POST",
        headers: { "x-admin-key": ADMIN_KEY },
      });
    } catch { /* non-fatal */ }

    return NextResponse.json({ ok: true, keywords: cleaned });
  } catch (err) {
    console.error("optout-keywords POST error:", err);
    return NextResponse.json({ error: "Erro ao salvar palavras de opt-out" }, { status: 500 });
  }
}
