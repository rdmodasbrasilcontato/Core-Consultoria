import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";

export async function GET() {
  try {
    const { data, error } = await supabaseAdmin
      .from("configuracoes")
      .select("*")
      .order("chave", { ascending: true });

    if (error) throw error;
    return NextResponse.json({ data: data ?? [] });
  } catch (err) {
    console.error("configuracoes GET error:", err);
    return NextResponse.json({ error: "Erro ao buscar configurações" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const { chave, valor } = body;
    if (!chave) return NextResponse.json({ error: "chave obrigatória" }, { status: 400 });

    const { data, error } = await supabaseAdmin
      .from("configuracoes")
      .upsert({ chave, valor, updated_at: new Date().toISOString() }, { onConflict: "chave" })
      .select()
      .single();

    if (error) throw error;
    return NextResponse.json(data);
  } catch (err) {
    console.error("configuracoes PATCH error:", err);
    return NextResponse.json({ error: "Erro ao atualizar configuração" }, { status: 500 });
  }
}
