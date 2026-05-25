import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";

export async function DELETE(req: NextRequest, { params }: { params: { clienteId: string } }) {
  try {
    const { searchParams } = new URL(req.url);
    const tipo = searchParams.get("tipo") ?? "curta";

    if (tipo === "curta") {
      const { error } = await supabaseAdmin
        .from("memoria_curta")
        .delete()
        .eq("cliente_id", params.clienteId);
      if (error) throw error;
    } else {
      const { error } = await supabaseAdmin
        .from("memoria_longa")
        .delete()
        .eq("cliente_id", params.clienteId);
      if (error) throw error;
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("memoria DELETE error:", err);
    return NextResponse.json({ error: "Erro ao limpar memória" }, { status: 500 });
  }
}
