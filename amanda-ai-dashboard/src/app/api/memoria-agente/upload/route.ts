import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";

export const dynamic = "force-dynamic";

const MAX_BYTES = 50 * 1024 * 1024; // 50 MB

export async function POST(req: NextRequest) {
  try {
    const form = await req.formData();
    const file = form.get("file") as File | null;

    if (!file) {
      return NextResponse.json({ error: "Arquivo não informado" }, { status: 400 });
    }
    if (file.type !== "application/pdf") {
      return NextResponse.json({ error: "Apenas arquivos PDF são aceitos" }, { status: 400 });
    }
    if (file.size > MAX_BYTES) {
      return NextResponse.json({ error: "Arquivo muito grande (máx. 50 MB)" }, { status: 400 });
    }

    const buffer  = Buffer.from(await file.arrayBuffer());
    const safeName = file.name.replace(/[^a-zA-Z0-9._\-]/g, "_");
    const caminho  = `${Date.now()}_${safeName}`;

    const { error: uploadErr } = await supabaseAdmin.storage
      .from("memoria-agente")
      .upload(caminho, buffer, { contentType: "application/pdf", upsert: false });

    if (uploadErr) {
      console.error("storage upload error:", uploadErr);
      return NextResponse.json({ error: uploadErr.message }, { status: 500 });
    }

    const { data: urlData } = supabaseAdmin.storage
      .from("memoria-agente")
      .getPublicUrl(caminho);

    const { data, error: dbErr } = await supabaseAdmin
      .from("memoria_agente")
      .insert({
        nome:        file.name,
        tipo_mime:   "application/pdf",
        tamanho:     file.size,
        caminho,
        url_publica: urlData.publicUrl,
      })
      .select()
      .single();

    if (dbErr) {
      await supabaseAdmin.storage.from("memoria-agente").remove([caminho]);
      throw dbErr;
    }

    return NextResponse.json({ ok: true, arquivo: data });
  } catch (err) {
    console.error("memoria-agente/upload POST error:", err);
    return NextResponse.json({ error: "Erro ao enviar arquivo" }, { status: 500 });
  }
}
