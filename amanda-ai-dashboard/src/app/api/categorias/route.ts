import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";

export async function GET() {
  try {
    const { data: cats, error } = await supabaseAdmin
      .from("categorias")
      .select("*")
      .order("nome", { ascending: true });

    if (error) throw error;

    // Count products per category
    const { data: counts } = await supabaseAdmin
      .from("produtos")
      .select("categoria_id");

    const countMap: Record<string, number> = {};
    for (const p of counts ?? []) {
      if (p.categoria_id) countMap[p.categoria_id] = (countMap[p.categoria_id] || 0) + 1;
    }

    const result = (cats ?? []).map((c) => ({
      ...c,
      total_produtos: countMap[c.id] || 0,
    }));

    return NextResponse.json({ data: result });
  } catch (err) {
    console.error("categorias GET error:", err);
    return NextResponse.json({ error: "Erro ao buscar categorias" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { data, error } = await supabaseAdmin
      .from("categorias")
      .insert({ ...body, created_at: new Date().toISOString() })
      .select()
      .single();

    if (error) throw error;
    return NextResponse.json(data, { status: 201 });
  } catch (err) {
    console.error("categorias POST error:", err);
    return NextResponse.json({ error: "Erro ao criar categoria" }, { status: 500 });
  }
}
