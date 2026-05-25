import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const search    = searchParams.get("search") ?? "";
    const status    = searchParams.get("status");
    const nivel     = searchParams.get("nivel_engajamento");
    const limit     = parseInt(searchParams.get("limit") ?? "50");
    const page      = parseInt(searchParams.get("page") ?? "1");
    const offset    = (page - 1) * limit;

    let query = supabaseAdmin
      .from("clientes")
      .select(`
        id, nome, nome_preferido, telefone, email, cidade, estado,
        nivel_engajamento, temperatura_lead, etapa_funil, status,
        opt_out, ia_ativa, ultima_interacao, ultima_compra,
        total_pedidos, valor_total_gasto, ticket_medio,
        emocao_recorrente, categoria_favorita, criado_em
      `, { count: "exact" })
      .order("ultima_interacao", { ascending: false, nullsFirst: false })
      .range(offset, offset + limit - 1);

    if (search) query = query.or(`nome.ilike.%${search}%,telefone.ilike.%${search}%`);
    if (status) query = query.eq("status", status);
    if (nivel)  query = query.eq("nivel_engajamento", nivel);

    const { data, error, count } = await query;
    if (error) throw error;

    return NextResponse.json({ data: data ?? [], total: count ?? 0, page, limit });
  } catch (err) {
    console.error("clientes GET error:", err);
    return NextResponse.json({ error: "Erro ao buscar clientes" }, { status: 500 });
  }
}
