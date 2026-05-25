import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const search = searchParams.get("search") ?? "";
    const limit  = parseInt(searchParams.get("limit") ?? "50");
    const page   = parseInt(searchParams.get("page") ?? "1");
    const offset = (page - 1) * limit;

    let query = supabaseAdmin
      .from("produtos")
      .select("*", { count: "exact" })
      .order("score_vendas", { ascending: false, nullsFirst: false })
      .range(offset, offset + limit - 1);

    if (search) query = query.ilike("nome", `%${search}%`);

    const { data, error, count } = await query;
    if (error) throw error;

    return NextResponse.json({ data: data ?? [], total: count ?? 0, page, limit });
  } catch (err) {
    console.error("produtos GET error:", err);
    return NextResponse.json({ error: "Erro ao buscar produtos" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { data, error } = await supabaseAdmin
      .from("produtos")
      .insert({ ...body, created_at: new Date().toISOString(), updated_at: new Date().toISOString() })
      .select()
      .single();

    if (error) throw error;
    return NextResponse.json(data, { status: 201 });
  } catch (err) {
    console.error("produtos POST error:", err);
    return NextResponse.json({ error: "Erro ao criar produto" }, { status: 500 });
  }
}
