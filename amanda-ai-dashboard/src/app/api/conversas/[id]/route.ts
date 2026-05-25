import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const { data, error } = await supabaseAdmin
      .from("mensagens")
      .select("id, tipo, conteudo, direcao, origem, emocao_detectada, criado_em, arquivo_url, transcricao_audio, descricao_imagem")
      .eq("conversa_id", params.id)
      .order("criado_em", { ascending: true })
      .limit(200);

    if (error) throw error;
    return NextResponse.json({ data: data ?? [] });
  } catch (err) {
    console.error("mensagens GET error:", err);
    return NextResponse.json({ error: "Erro ao buscar mensagens" }, { status: 500 });
  }
}
