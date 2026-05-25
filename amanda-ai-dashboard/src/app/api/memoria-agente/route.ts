import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const { data, error } = await supabaseAdmin
      .from("memoria_agente")
      .select("*")
      .order("criado_em", { ascending: false });

    if (error) throw error;
    return NextResponse.json({ arquivos: data ?? [] });
  } catch (err) {
    console.error("memoria-agente GET error:", err);
    return NextResponse.json({ arquivos: [] });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const { id, caminho } = (await req.json()) as { id: string; caminho: string };

    if (caminho) {
      await supabaseAdmin.storage.from("memoria-agente").remove([caminho]);
    }

    const { error } = await supabaseAdmin
      .from("memoria_agente")
      .delete()
      .eq("id", id);

    if (error) throw error;
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("memoria-agente DELETE error:", err);
    return NextResponse.json({ error: "Erro ao remover arquivo" }, { status: 500 });
  }
}
