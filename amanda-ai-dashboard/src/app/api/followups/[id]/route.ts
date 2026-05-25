import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const body = await req.json();
    const { action, agendado_para } = body;
    const id = params.id;
    const now = new Date().toISOString();

    let update: Record<string, unknown> = {};

    // Use updated_at or atualizado_em depending on schema
    if (action === "cancelar") {
      update = { status: "cancelado" };
    } else if (action === "enviar_agora") {
      update = { agendado_para: new Date(Date.now() - 30000).toISOString(), status: "pendente" };
      // Try to trigger Amanda backend
      try {
        await fetch(`${process.env.AMANDA_BACKEND_URL}/admin/followups/process`, {
          method: "POST",
          headers: { "x-admin-key": process.env.AMANDA_ADMIN_KEY ?? "" },
          signal: AbortSignal.timeout(5000),
        });
      } catch { /* cron will pick it up */ }
    } else if (action === "reagendar" && agendado_para) {
      update = { agendado_para, status: "pendente" };
    } else if (action === "retomar") {
      update = { status: "pendente" };
    }

    if (Object.keys(update).length === 0) {
      return NextResponse.json({ error: "Ação inválida" }, { status: 400 });
    }

    const { data, error } = await supabaseAdmin
      .from("followups")
      .update(update)
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;
    return NextResponse.json(data);
  } catch (err) {
    console.error("followup PATCH error:", err);
    return NextResponse.json({ error: "Erro ao atualizar follow-up" }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const { error } = await supabaseAdmin
      .from("followups")
      .update({ status: "cancelado" })
      .eq("id", params.id);

    if (error) throw error;
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("followup DELETE error:", err);
    return NextResponse.json({ error: "Erro ao cancelar follow-up" }, { status: 500 });
  }
}
