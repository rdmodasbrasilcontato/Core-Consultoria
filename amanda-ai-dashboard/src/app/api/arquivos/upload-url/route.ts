import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";

export const dynamic = "force-dynamic";

const ALLOWED_MIME = [
  "image/jpeg", "image/png", "image/gif", "image/webp",
  "video/mp4", "video/quicktime", "video/x-msvideo",
  "audio/mpeg", "audio/wav", "audio/ogg", "audio/mp4", "audio/x-m4a",
  "application/pdf", "text/plain",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
];

const MAX_BYTES = 50 * 1024 * 1024;

export async function POST(req: NextRequest) {
  try {
    const { url, categoria = "midia" } = await req.json();

    if (!url || typeof url !== "string") {
      return NextResponse.json({ error: "URL não informada" }, { status: 400 });
    }

    let fetchRes: Response;
    try {
      fetchRes = await fetch(url, { signal: AbortSignal.timeout(30_000) });
    } catch {
      return NextResponse.json({ error: "Não foi possível acessar a URL informada" }, { status: 400 });
    }

    if (!fetchRes.ok) {
      return NextResponse.json({ error: `Erro ao baixar: HTTP ${fetchRes.status}` }, { status: 400 });
    }

    const contentType = fetchRes.headers.get("content-type")?.split(";")[0].trim() ?? "";
    if (!ALLOWED_MIME.includes(contentType)) {
      return NextResponse.json({ error: `Tipo não suportado: ${contentType || "desconhecido"}` }, { status: 400 });
    }

    const arrayBuffer = await fetchRes.arrayBuffer();
    if (arrayBuffer.byteLength > MAX_BYTES) {
      return NextResponse.json({ error: "Arquivo muito grande (máx. 50 MB)" }, { status: 400 });
    }

    const buffer   = Buffer.from(arrayBuffer);
    const rawName  = url.split("/").pop()?.split("?")[0] ?? "arquivo";
    const safeName = rawName.replace(/[^a-zA-Z0-9._\-]/g, "_");
    const caminho  = `${categoria}/${Date.now()}_${safeName}`;

    const { error: uploadErr } = await supabaseAdmin.storage
      .from("arquivos")
      .upload(caminho, buffer, { contentType, upsert: false });

    if (uploadErr) {
      return NextResponse.json({ error: uploadErr.message }, { status: 500 });
    }

    const { data: urlData } = supabaseAdmin.storage
      .from("arquivos")
      .getPublicUrl(caminho);

    const { data, error: dbErr } = await supabaseAdmin
      .from("arquivos")
      .insert({
        nome:          rawName,
        categoria,
        tipo_mime:     contentType,
        tamanho:       buffer.byteLength,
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
    console.error("upload-url POST error:", err);
    return NextResponse.json({ error: "Erro ao importar arquivo da URL" }, { status: 500 });
  }
}
