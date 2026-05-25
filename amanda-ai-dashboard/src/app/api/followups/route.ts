import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status");
    const tipo   = searchParams.get("tipo");
    const limit  = parseInt(searchParams.get("limit") ?? "100");
    const page   = parseInt(searchParams.get("page") ?? "1");
    const offset = (page - 1) * limit;

    let query = supabaseAdmin
      .from("followups")
      .select(`
        *,
        clientes (
          id, nome, nome_preferido, telefone,
          nivel_engajamento, temperatura_lead, etapa_funil,
          emocao_recorrente, opt_out, followup_pausado, status
        )
      `, { count: "exact" })
      .order("agendado_para", { ascending: true })
      .range(offset, offset + limit - 1);

    if (status) query = query.eq("status", status);
    if (tipo)   query = query.eq("tipo", tipo);

    const { data, error, count } = await query;
    if (error) throw error;

    return NextResponse.json({ data: data ?? [], total: count ?? 0, page, limit });
  } catch (err) {
    console.error("followups GET error:", err);
    return NextResponse.json({ error: "Erro ao buscar follow-ups" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { cliente_id, tipo, etapa, mensagem_gerada, agendado_para, conversa_id } = body;

    if (!cliente_id || !etapa || !agendado_para) {
      return NextResponse.json({ error: "cliente_id, etapa e agendado_para são obrigatórios" }, { status: 400 });
    }

    // Check max 2 pending per client
    const { count } = await supabaseAdmin
      .from("followups")
      .select("id", { count: "exact", head: true })
      .eq("cliente_id", cliente_id)
      .eq("status", "pendente");

    if ((count ?? 0) >= 2) {
      return NextResponse.json({ error: "Cliente já tem 2 follow-ups pendentes" }, { status: 409 });
    }

    const insertData: Record<string, unknown> = {
      cliente_id,
      conversa_id: conversa_id ?? null,
      tipo: tipo ?? "reativacao",
      etapa,
      agendado_para,
      status: "pendente",
    };

    // Only include mensagem_gerada if provided
    if (mensagem_gerada) insertData["mensagem_gerada"] = mensagem_gerada;

    const { data, error } = await supabaseAdmin
      .from("followups")
      .insert(insertData)
      .select()
      .single();

    if (error) throw error;
    return NextResponse.json(data, { status: 201 });
  } catch (err) {
    console.error("followups POST error:", err);
    return NextResponse.json({ error: "Erro ao criar follow-up" }, { status: 500 });
  }
}
