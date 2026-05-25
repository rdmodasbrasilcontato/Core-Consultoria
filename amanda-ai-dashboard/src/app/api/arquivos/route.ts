import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";

export const dynamic = "force-dynamic";

// ── GET: lista arquivos por categoria ──────────────────────
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const categoria = searchParams.get("categoria");

  try {
    let query = supabaseAdmin
      .from("arquivos")
      .select("*")
      .order("criado_em", { ascending: false });

    if (categoria) query = query.eq("categoria", categoria);

    const { data, error } = await query;
    if (error) throw error;

    return NextResponse.json({ arquivos: data ?? [] });
  } catch (err) {
    console.error("arquivos GET error:", err);
    return NextResponse.json({ arquivos: [] });
  }
}

// ── DELETE: remove arquivo do storage e da tabela ─────────
export async function DELETE(req: NextRequest) {
  try {
    const { id, caminho } = await req.json() as { id: string; caminho: string };

    if (caminho) {
      await supabaseAdmin.storage.from("arquivos").remove([caminho]);
    }

    const { error } = await supabaseAdmin
      .from("arquivos")
      .delete()
      .eq("id", id);

    if (error) throw error;

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("arquivos DELETE error:", err);
    return NextResponse.json({ error: "Erro ao remover arquivo" }, { status: 500 });
  }
}

// ── PATCH: atualiza palavras-chave ────────────────────────
export async function PATCH(req: NextRequest) {
  try {
    const { id, palavras_chave } = await req.json() as { id: string; palavras_chave: string[] };

    const { error } = await supabaseAdmin
      .from("arquivos")
      .update({ palavras_chave })
      .eq("id", id);

    if (error) throw error;

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("arquivos PATCH error:", err);
    return NextResponse.json({ error: "Erro ao salvar palavras-chave" }, { status: 500 });
  }
}
