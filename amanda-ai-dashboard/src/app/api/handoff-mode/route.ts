import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";

const BACKEND_URL = process.env.AMANDA_BACKEND_URL ?? "http://localhost:3000";
const ADMIN_KEY   = process.env.AMANDA_ADMIN_KEY   ?? "";

export async function GET() {
  try {
    const { data, error } = await supabaseAdmin
      .from("system_settings")
      .select("value")
      .eq("key", "handoff_mode_ativo")
      .single();

    if (error && error.code !== "PGRST116") throw error;
    return NextResponse.json({ ativo: data?.value === "true" });
  } catch (err) {
    console.error("handoff-mode GET error:", err);
    return NextResponse.json({ ativo: false });
  }
}

export async function POST(req: NextRequest) {
  try {
    const { ativo } = await req.json() as { ativo: boolean };
    if (typeof ativo !== "boolean") {
      return NextResponse.json({ error: "ativo deve ser booleano" }, { status: 400 });
    }

    // upsert — cria a linha se ainda não existir
    const { error } = await supabaseAdmin
      .from("system_settings")
      .upsert(
        { key: "handoff_mode_ativo", value: ativo ? "true" : "false", atualizado_em: new Date().toISOString() },
        { onConflict: "key" }
      );

    if (error) throw error;

    // Notifica o backend para recarregar a configuração
    try {
      await fetch(`${BACKEND_URL}/admin/handoff-mode/reload`, {
        method: "POST",
        headers: { "x-admin-key": ADMIN_KEY },
      });
    } catch { /* non-fatal */ }

    return NextResponse.json({ ok: true, ativo });
  } catch (err) {
    console.error("handoff-mode POST error:", err);
    return NextResponse.json({ error: "Erro ao atualizar modo handoff" }, { status: 500 });
  }
}
