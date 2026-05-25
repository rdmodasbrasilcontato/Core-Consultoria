import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const tipo    = searchParams.get("tipo") ?? "clientes";
    const periodo = parseInt(searchParams.get("periodo") ?? "30");
    const desde   = new Date(Date.now() - periodo * 24 * 60 * 60 * 1000).toISOString();

    if (tipo === "clientes") {
      const { data, error } = await supabaseAdmin
        .from("clientes")
        .select("id, nome, telefone, email, nivel_engajamento, temperatura_lead, etapa_funil, status, valor_total_gasto, total_pedidos, ticket_medio, ultima_interacao, criado_em")
        .order("temperatura_lead", { ascending: false });
      if (error) throw error;
      return NextResponse.json({ data: data ?? [], total: data?.length ?? 0 });
    }

    if (tipo === "followups") {
      const { data, error } = await supabaseAdmin
        .from("followups")
        .select("id, tipo, etapa, status, agendado_para, enviado_em, tentativas, criado_em, clientes(nome, telefone)")
        .gte("criado_em", desde)
        .order("criado_em", { ascending: false });
      if (error) throw error;
      return NextResponse.json({ data: data ?? [], total: data?.length ?? 0 });
    }

    if (tipo === "pedidos") {
      const { data, error } = await supabaseAdmin
        .from("pedidos")
        .select("id, numero_pedido, status, subtotal, frete, desconto, total, forma_pagamento, created_at, clientes(nome, telefone)")
        .gte("created_at", desde)
        .order("created_at", { ascending: false });
      if (error) throw error;
      const totalValue = (data ?? []).reduce((s, p) => s + (p.total || 0), 0);
      return NextResponse.json({ data: data ?? [], total: data?.length ?? 0, totalValue });
    }

    if (tipo === "mensagens") {
      const { data, error, count } = await supabaseAdmin
        .from("mensagens")
        .select("id, tipo, direcao, origem, criado_em, clientes(nome, telefone)", { count: "exact" })
        .gte("criado_em", desde)
        .order("criado_em", { ascending: false })
        .limit(500);
      if (error) throw error;
      return NextResponse.json({ data: data ?? [], total: count ?? 0 });
    }

    return NextResponse.json({ error: "tipo inválido" }, { status: 400 });
  } catch (err) {
    console.error("reports GET error:", err);
    return NextResponse.json({ error: "Erro ao gerar relatório" }, { status: 500 });
  }
}
