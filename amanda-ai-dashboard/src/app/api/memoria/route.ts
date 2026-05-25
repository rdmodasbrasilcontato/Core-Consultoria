import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const tipo       = searchParams.get("tipo") ?? "long"; // short | long | scores
    const cliente_id = searchParams.get("cliente_id");
    const limit      = parseInt(searchParams.get("limit") ?? "50");
    const page       = parseInt(searchParams.get("page") ?? "1");
    const offset     = (page - 1) * limit;

    if (tipo === "short") {
      let query = supabaseAdmin
        .from("memoria_curta")
        .select(`
          id, conteudo, contexto, relevancia, criado_em,
          clientes (id, nome, nome_preferido, telefone),
          conversas (id, canal, status)
        `, { count: "exact" })
        .order("criado_em", { ascending: false })
        .range(offset, offset + limit - 1);

      if (cliente_id) query = query.eq("cliente_id", cliente_id);

      const { data, error, count } = await query;
      if (error) throw error;
      return NextResponse.json({ data: data ?? [], total: count ?? 0 });
    }

    if (tipo === "scores") {
      let query = supabaseAdmin
        .from("lead_scores")
        .select(`
          id, evento, pontos_adicionados, score_resultante, temperatura, criado_em,
          clientes (id, nome, nome_preferido, telefone)
        `, { count: "exact" })
        .order("criado_em", { ascending: false })
        .range(offset, offset + limit - 1);

      if (cliente_id) query = query.eq("cliente_id", cliente_id);

      const { data, error, count } = await query;
      if (error) throw error;
      return NextResponse.json({ data: data ?? [], total: count ?? 0 });
    }

    // Default: long
    let query = supabaseAdmin
      .from("memoria_longa")
      .select(`
        id, tipo_memoria, conteudo, resumo, importancia,
        ultima_utilizacao, frequencia, criado_em, atualizado_em,
        clientes (id, nome, nome_preferido, telefone)
      `, { count: "exact" })
      .order("importancia", { ascending: false, nullsFirst: false })
      .range(offset, offset + limit - 1);

    if (cliente_id) query = query.eq("cliente_id", cliente_id);

    const { data, error, count } = await query;
    if (error) throw error;
    return NextResponse.json({ data: data ?? [], total: count ?? 0 });
  } catch (err) {
    console.error("memoria GET error:", err);
    return NextResponse.json({ error: "Erro ao buscar memória" }, { status: 500 });
  }
}
