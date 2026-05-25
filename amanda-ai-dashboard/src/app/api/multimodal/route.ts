import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const tipo  = searchParams.get("tipo") ?? "imagens"; // imagens | audios | documentos
    const limit = parseInt(searchParams.get("limit") ?? "30");
    const page  = parseInt(searchParams.get("page") ?? "1");
    const offset = (page - 1) * limit;

    if (tipo === "audios") {
      const { data, error, count } = await supabaseAdmin
        .from("audios_recebidos")
        .select(`
          id, audio_url, storage_path, transcricao, emocao_detectada, duracao, criado_em,
          clientes (id, nome, nome_preferido, telefone)
        `, { count: "exact" })
        .order("criado_em", { ascending: false })
        .range(offset, offset + limit - 1);

      if (error) throw error;
      return NextResponse.json({ data: data ?? [], total: count ?? 0 });
    }

    if (tipo === "documentos") {
      const { data, error, count } = await supabaseAdmin
        .from("documentos_recebidos")
        .select(`
          id, arquivo_url, nome_arquivo, texto_extraido, criado_em,
          clientes (id, nome, nome_preferido, telefone)
        `, { count: "exact" })
        .order("criado_em", { ascending: false })
        .range(offset, offset + limit - 1);

      if (error) throw error;
      return NextResponse.json({ data: data ?? [], total: count ?? 0 });
    }

    // Default: imagens
    const { data, error, count } = await supabaseAdmin
      .from("imagens_recebidas")
      .select(`
        id, imagem_url, storage_path, descricao_ia, ocr_texto, criado_em,
        clientes (id, nome, nome_preferido, telefone)
      `, { count: "exact" })
      .order("criado_em", { ascending: false })
      .range(offset, offset + limit - 1);

    if (error) throw error;
    return NextResponse.json({ data: data ?? [], total: count ?? 0 });
  } catch (err) {
    console.error("multimodal GET error:", err);
    return NextResponse.json({ error: "Erro ao buscar multimodal" }, { status: 500 });
  }
}
