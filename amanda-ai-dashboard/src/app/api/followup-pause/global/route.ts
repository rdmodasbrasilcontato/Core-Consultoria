import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";

const BACKEND_URL = process.env.AMANDA_BACKEND_URL ?? "http://localhost:3000";
const ADMIN_KEY   = process.env.AMANDA_ADMIN_KEY   ?? "";

export async function GET() {
  try {
    const { data, error } = await supabaseAdmin
      .from("system_settings")
      .select("value")
      .eq("key", "followup_global_pausado")
      .single();

    if (error) throw error;
    return NextResponse.json({ pausado: data?.value === "true" });
  } catch (err) {
    console.error("followup-pause/global GET error:", err);
    return NextResponse.json({ pausado: false });
  }
}

export async function POST(req: NextRequest) {
  try {
    const { pausado } = await req.json() as { pausado: boolean };
    if (typeof pausado !== "boolean") {
      return NextResponse.json({ error: "pausado deve ser booleano" }, { status: 400 });
    }

    const { error } = await supabaseAdmin
      .from("system_settings")
      .update({ value: pausado ? "true" : "false", atualizado_em: new Date().toISOString() })
      .eq("key", "followup_global_pausado");

    if (error) throw error;

    // Tell backend to invalidate its cache
    try {
      await fetch(`${BACKEND_URL}/admin/followup-pause/global/reload`, {
        method: "POST",
        headers: { "x-admin-key": ADMIN_KEY },
      });
    } catch { /* non-fatal */ }

    return NextResponse.json({ ok: true, pausado });
  } catch (err) {
    console.error("followup-pause/global POST error:", err);
    return NextResponse.json({ error: "Erro ao atualizar pausa global" }, { status: 500 });
  }
}
