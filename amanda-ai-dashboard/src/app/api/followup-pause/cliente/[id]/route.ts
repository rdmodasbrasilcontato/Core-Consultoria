import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";

const BACKEND_URL = process.env.AMANDA_BACKEND_URL ?? "http://localhost:3000";
const ADMIN_KEY   = process.env.AMANDA_ADMIN_KEY   ?? "";

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const { data, error } = await supabaseAdmin
      .from("clientes")
      .select("followup_pausado")
      .eq("id", params.id)
      .single();

    if (error) throw error;
    return NextResponse.json({ pausado: data?.followup_pausado ?? false });
  } catch (err) {
    console.error("followup-pause/cliente GET error:", err);
    return NextResponse.json({ pausado: false });
  }
}

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const { pausado } = await req.json() as { pausado: boolean };
    if (typeof pausado !== "boolean") {
      return NextResponse.json({ error: "pausado deve ser booleano" }, { status: 400 });
    }

    const { error } = await supabaseAdmin
      .from("clientes")
      .update({ followup_pausado: pausado })
      .eq("id", params.id);

    if (error) throw error;

    // If pausing, also cancel pending follow-ups for this client
    if (pausado) {
      await supabaseAdmin
        .from("followups")
        .update({ status: "cancelado", cancelado_por: "followup_pausado_admin", atualizado_em: new Date().toISOString() })
        .eq("cliente_id", params.id)
        .eq("status", "pendente");
    }

    // Tell backend to apply immediately (it reads from DB on next job cycle)
    try {
      await fetch(`${BACKEND_URL}/admin/followup-pause/cliente/${params.id}`, {
        method: "POST",
        headers: { "x-admin-key": ADMIN_KEY, "Content-Type": "application/json" },
        body: JSON.stringify({ pausado }),
      });
    } catch { /* non-fatal */ }

    return NextResponse.json({ ok: true, pausado });
  } catch (err) {
    console.error("followup-pause/cliente POST error:", err);
    return NextResponse.json({ error: "Erro ao atualizar pausa do cliente" }, { status: 500 });
  }
}
