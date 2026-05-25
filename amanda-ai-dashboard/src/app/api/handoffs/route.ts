import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";

export async function GET(_req: NextRequest) {
  try {
    const { data, error, count } = await supabaseAdmin
      .from("handoffs")
      .select(`
        id, motivo, assumido_por, ia_pausada, reativar_em,
        contexto_handoff, status, criado_em,
        clientes (id, nome, nome_preferido, telefone)
      `, { count: "exact" })
      .eq("status", "ativo")
      .order("criado_em", { ascending: false });

    if (error) throw error;
    return NextResponse.json({ data: data ?? [], total: count ?? 0 });
  } catch (err) {
    console.error("handoffs GET error:", err);
    return NextResponse.json({ error: "Erro ao buscar handoffs" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const { id, action } = await req.json();
    if (!id) return NextResponse.json({ error: "id obrigatório" }, { status: 400 });

    const update = action === "resolver"
      ? { status: "resolvido", resolvido_em: new Date().toISOString(), resolvido_por: "dashboard" }
      : { ia_pausada: false };

    const { data, error } = await supabaseAdmin
      .from("handoffs")
      .update(update)
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;

    if (action === "resolver") {
      // Reactivate IA on client
      await supabaseAdmin
        .from("clientes")
        .update({ humano_assumiu: false, ia_ativa: true, atualizado_em: new Date().toISOString() })
        .eq("id", (data as any).cliente_id);
    }

    return NextResponse.json(data);
  } catch (err) {
    console.error("handoff PATCH error:", err);
    return NextResponse.json({ error: "Erro ao atualizar handoff" }, { status: 500 });
  }
}
