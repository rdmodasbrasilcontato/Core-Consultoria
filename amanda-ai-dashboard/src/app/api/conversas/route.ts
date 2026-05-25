import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const status  = searchParams.get("status");
    const limit   = parseInt(searchParams.get("limit") ?? "30");
    const page    = parseInt(searchParams.get("page") ?? "1");
    const offset  = (page - 1) * limit;

    let query = supabaseAdmin
      .from("conversas")
      .select(`
        id, canal, status, ultima_mensagem, ultima_mensagem_em,
        quantidade_mensagens, emocao_detectada, lead_score,
        etapa_funil, handoff_ativo, followup_ativo,
        criado_em, atualizado_em,
        clientes (
          id, nome, nome_preferido, telefone,
          nivel_engajamento, temperatura_lead
        )
      `, { count: "exact" })
      .order("ultima_mensagem_em", { ascending: false, nullsFirst: false })
      .range(offset, offset + limit - 1);

    if (status) query = query.eq("status", status);

    const { data, error, count } = await query;
    if (error) throw error;

    return NextResponse.json({ data: data ?? [], total: count ?? 0, page, limit });
  } catch (err) {
    console.error("conversas GET error:", err);
    return NextResponse.json({ error: "Erro ao buscar conversas" }, { status: 500 });
  }
}
