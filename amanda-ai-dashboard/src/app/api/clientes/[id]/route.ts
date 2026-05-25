import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const { data, error } = await supabaseAdmin
      .from("clientes")
      .select("*")
      .eq("id", params.id)
      .single();

    if (error) throw error;
    if (!data) return NextResponse.json({ error: "Cliente não encontrado" }, { status: 404 });
    return NextResponse.json(data);
  } catch (err) {
    console.error("cliente GET error:", err);
    return NextResponse.json({ error: "Erro ao buscar cliente" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const body = await req.json();
    const allowed = [
      "nome", "nome_preferido", "email", "cidade", "estado",
      "observacoes", "ia_ativa", "status", "opt_out", "bloqueado",
    ];
    const update: Record<string, unknown> = { atualizado_em: new Date().toISOString() };
    for (const key of allowed) {
      if (key in body) update[key] = body[key];
    }

    const { data, error } = await supabaseAdmin
      .from("clientes")
      .update(update)
      .eq("id", params.id)
      .select()
      .single();

    if (error) throw error;
    return NextResponse.json(data);
  } catch (err) {
    console.error("cliente PATCH error:", err);
    return NextResponse.json({ error: "Erro ao atualizar cliente" }, { status: 500 });
  }
}
