import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const tipo   = searchParams.get("tipo");
    const origem = searchParams.get("origem");
    const limit  = parseInt(searchParams.get("limit") ?? "100");
    const page   = parseInt(searchParams.get("page") ?? "1");
    const offset = (page - 1) * limit;

    let query = supabaseAdmin
      .from("logs_sistema")
      .select("id, tipo, origem, mensagem, erro, metadata, created_at", { count: "exact" })
      .order("created_at", { ascending: false })
      .range(offset, offset + limit - 1);

    if (tipo)   query = query.eq("tipo", tipo);
    if (origem) query = query.eq("origem", origem);

    const { data, error, count } = await query;
    if (error) throw error;

    return NextResponse.json({ data: data ?? [], total: count ?? 0 });
  } catch (err) {
    console.error("logs GET error:", err);
    return NextResponse.json({ error: "Erro ao buscar logs" }, { status: 500 });
  }
}
