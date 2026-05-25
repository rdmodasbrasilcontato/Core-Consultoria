import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";

export const dynamic = "force-dynamic";

const ALLOWED_ALL = [
  "application/pdf", "text/plain",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "image/jpeg", "image/png", "image/gif", "image/webp",
  "video/mp4", "video/quicktime", "video/x-msvideo",
  "audio/mpeg", "audio/wav", "audio/ogg", "audio/mp4", "audio/x-m4a",
];

const MAX_BYTES = 50 * 1024 * 1024; // 50 MB

export async function POST(req: NextRequest) {
  try {
    const form      = await req.formData();
    const file      = form.get("file") as File | null;
    const categoria = (form.get("categoria") as string | null) ?? "conhecimento";

    if (!file) {
      return NextResponse.json({ error: "Arquivo não informado" }, { status: 400 });
    }
    if (file.size > MAX_BYTES) {
      return NextResponse.json({ error: "Arquivo muito grande (máx. 50 MB)" }, { status: 400 });
    }

    if (!ALLOWED_ALL.includes(file.type)) {
      return NextResponse.json({ error: `Formato não suportado: ${file.type}` }, { status: 400 });
    }

    const buffer   = Buffer.from(await file.arrayBuffer());
    const safeName = file.name.replace(/[^a-zA-Z0-9._\-]/g, "_");
    const caminho  = `${categoria}/${Date.now()}_${safeName}`;

    const { error: uploadErr } = await supabaseAdmin.storage
      .from("arquivos")
      .upload(caminho, buffer, { contentType: file.type, upsert: false });

    if (uploadErr) {
      console.error("storage upload error:", uploadErr);
      return NextResponse.json({ error: uploadErr.message }, { status: 500 });
    }

    const { data: urlData } = supabaseAdmin.storage
      .from("arquivos")
      .getPublicUrl(caminho);

    const { data, error: dbErr } = await supabaseAdmin
      .from("arquivos")
      .insert({
        nome:          file.name,
        categoria,
        tipo_mime:     file.type,
        tamanho:       file.size,
        caminho,
        url_publica:   urlData.publicUrl,
        palavras_chave: [],
      })
      .select()
      .single();

    if (dbErr) {
      await supabaseAdmin.storage.from("arquivos").remove([caminho]);
      throw dbErr;
    }

    return NextResponse.json({ ok: true, arquivo: data });
  } catch (err) {
    console.error("arquivos/upload POST error:", err);
    return NextResponse.json({ error: "Erro ao enviar arquivo" }, { status: 500 });
  }
}
